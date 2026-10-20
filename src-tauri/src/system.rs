//! Dados reais da máquina. Nada aqui vem do front: o script é uma constante compilada no
//! binário e o resultado é só leitura (nenhum valor de sistema é alterado).
use crate::pwsh;
use std::thread::sleep;
use std::time::Duration;

const SYSTEM_SCRIPT: &str = r#"
$cpus = @(Get-CimInstance Win32_Processor)
$cpu = $cpus[0]
$cores = 0; $threads = 0
foreach ($c in $cpus) { $cores += [int]$c.NumberOfCores; $threads += [int]$c.NumberOfLogicalProcessors }
$cs = Get-CimInstance Win32_ComputerSystem
$os = Get-CimInstance Win32_OperatingSystem
$uptime = [int64]((New-TimeSpan -Start $os.LastBootUpTime -End (Get-Date)).TotalSeconds)
$gpu = @(Get-CimInstance Win32_VideoController | Sort-Object -Descending AdapterRAM)[0]
$vram = [int64]0
if ($gpu) { $vram = [int64]$gpu.AdapterRAM }
if ($vram -le 0 -or $vram -ge 4200000000) {
  $best = [int64]0
  foreach ($k in @(Get-ChildItem 'HKLM:\SYSTEM\CurrentControlSet\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}')) {
    if ($k.PSChildName -notmatch '^\d{4}$') { continue }
    $hr = (Get-ItemProperty -Path $k.PSPath -Name HardwareReserved).HardwareReserved
    if ($hr -and $hr.Length -ge 32) {
      $val = [int64]([BitConverter]::ToUInt64($hr, 24))
      if ($val -gt 67108864 -and $val -lt 109951162777 -and $val -gt $best) { $best = $val }
    }
  }
  if ($best -gt 0) { $vram = $best }
}
$mods = @(Get-CimInstance Win32_PhysicalMemory)
$speed = 0
foreach ($m in $mods) { if ([int]$m.ConfiguredClockSpeed -gt $speed) { $speed = [int]$m.ConfiguredClockSpeed } }
$sys = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID='C:'"
$bios = Get-CimInstance Win32_BIOS
$diskFree = 0; $diskTotal = 0
foreach ($d in @(Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3')) { $diskFree += [int64]$d.FreeSpace; $diskTotal += [int64]$d.Size }
[pscustomobject]@{
  cpuName = ($cpu.Name -replace '\s+', ' ').Trim()
  cpuCores = $cores
  cpuThreads = $threads
  cpuMaxMhz = [int]$cpu.MaxClockSpeed
  gpuName = $gpu.Name
  gpuVendor = $gpu.AdapterCompatibility
  gpuDriver = $gpu.DriverVersion
  gpuVramMb = [int64]($vram / 1MB)
  ramTotalMb = [int64]($cs.TotalPhysicalMemory / 1MB)
  ramModules = $mods.Count
  ramSpeedMhz = $speed
  diskFreeMb = [int64]($sys.FreeSpace / 1MB)
  diskTotalMb = [int64]($sys.Size / 1MB)
  diskFreeAllMb = [int64]($diskFree / 1MB)
  diskTotalAllMb = [int64]($diskTotal / 1MB)
  manufacturer = $cs.Manufacturer
  model = $cs.Model
  biosVendor = $bios.Manufacturer
  biosVersion = $bios.SMBIOSBIOSVersion
  osName = ($os.Caption -replace '\s+', ' ').Trim()
  osVersion = $os.DisplayVersion
  osBuild = $os.BuildNumber
  osArch = $os.OSArchitecture
  uptimeSeconds = $uptime
} | ConvertTo-Json -Compress
"#;

#[repr(C)]
#[derive(Default, Clone, Copy)]
struct FileTime {
    low: u32,
    high: u32,
}

impl FileTime {
    fn as_u64(self) -> u64 {
        ((self.high as u64) << 32) | self.low as u64
    }
}

#[repr(C)]
struct MemoryStatusEx {
    length: u32,
    memory_load: u32,
    total_physical: u64,
    available_physical: u64,
    total_page_file: u64,
    available_page_file: u64,
    total_virtual: u64,
    available_virtual: u64,
    available_extended_virtual: u64,
}

extern "system" {
    fn GlobalMemoryStatusEx(buffer: *mut MemoryStatusEx) -> i32;
    fn GetSystemTimes(idle: *mut FileTime, kernel: *mut FileTime, user: *mut FileTime) -> i32;
    fn GetDiskFreeSpaceExW(
        root: *const u16,
        available: *mut u64,
        total: *mut u64,
        total_free: *mut u64,
    ) -> i32;
}

/// Uso do disco do sistema medido na hora. Vem aqui e não na leitura estática porque o
/// anel da interface precisa se mexer sozinho, sem chamar o PowerShell de novo.
fn live_disk() -> Option<(f64, u64, u64)> {
    let drive = std::env::var("SystemDrive").unwrap_or_else(|_| "C:".to_string());
    let root: Vec<u16> = format!("{drive}\\")
        .encode_utf16()
        .chain(std::iter::once(0))
        .collect();
    let mut available = 0u64;
    let mut total = 0u64;
    let mut total_free = 0u64;
    let read = unsafe { GetDiskFreeSpaceExW(root.as_ptr(), &mut available, &mut total, &mut total_free) };
    if read == 0 || total == 0 {
        return None;
    }
    let percent = (total - total_free.min(total)) as f64 * 100.0 / total as f64;
    Some((percent, available / 1024 / 1024, total / 1024 / 1024))
}

fn live_usage() -> serde_json::Value {
    let mut first = (FileTime::default(), FileTime::default(), FileTime::default());
    let mut second = first;
    let mut ok_times = false;
    let mut total_ram_mb = 0u64;
    let mut used_ram_mb = 0u64;

    unsafe {
        let mut status = MemoryStatusEx {
            length: std::mem::size_of::<MemoryStatusEx>() as u32,
            memory_load: 0,
            total_physical: 0,
            available_physical: 0,
            total_page_file: 0,
            available_page_file: 0,
            total_virtual: 0,
            available_virtual: 0,
            available_extended_virtual: 0,
        };
        if GlobalMemoryStatusEx(&mut status) != 0 {
            total_ram_mb = status.total_physical / 1024 / 1024;
            used_ram_mb = (status.total_physical - status.available_physical) / 1024 / 1024;
        }
        if GetSystemTimes(&mut first.0, &mut first.1, &mut first.2) != 0 {
            // A janela precisa ser tão longa quanto a do Gerenciador de Tarefas (1 s). Com 250 ms
            // o painel mostrava 3% enquanto o Gerenciador marcava 7%: amostra curta demais.
            sleep(Duration::from_millis(900));
            ok_times = GetSystemTimes(&mut second.0, &mut second.1, &mut second.2) != 0;
        }
    }

    let mut cpu_percent = 0f64;
    if ok_times {
        let idle = second.0.as_u64().saturating_sub(first.0.as_u64()) as f64;
        let kernel = second.1.as_u64().saturating_sub(first.1.as_u64()) as f64;
        let user = second.2.as_u64().saturating_sub(first.2.as_u64()) as f64;
        let total = kernel + user;
        if total > 0.0 {
            cpu_percent = ((total - idle) / total * 100.0).clamp(0.0, 100.0);
        }
    }
    let ram_percent = if total_ram_mb > 0 {
        used_ram_mb as f64 * 100.0 / total_ram_mb as f64
    } else {
        0.0
    };
    let (disk_percent, disk_free_mb, disk_total_mb) = live_disk().unwrap_or((0.0, 0, 0));

    serde_json::json!({
        "cpuPercent": (cpu_percent * 10.0).round() / 10.0,
        "ramUsedMb": used_ram_mb,
        "ramTotalMb": total_ram_mb,
        "ramPercent": (ram_percent * 10.0).round() / 10.0,
        "diskPercent": (disk_percent * 10.0).round() / 10.0,
        "diskFreeMb": disk_free_mb,
        "diskTotalMb": disk_total_mb,
    })
}

#[tauri::command]
pub async fn get_system_info() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(|| pwsh::run_json(&pwsh::script(SYSTEM_SCRIPT)))
        .await
        .map_err(|_| "Não foi possível consultar o Windows neste computador".to_string())?
}

#[tauri::command]
pub async fn get_live_usage() -> Result<serde_json::Value, String> {
    tauri::async_runtime::spawn_blocking(live_usage)
        .await
        .map_err(|_| "Não foi possível medir o uso do sistema".to_string())
}
