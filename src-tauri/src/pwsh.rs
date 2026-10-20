//! Executa scripts PowerShell embutidos no binario (nunca vindos da interface) de forma
//! oculta e devolve JSON já analisado. Toda string aqui é constante de código.
use std::process::Command;

/// Sem isto, cada filho console abre uma janela preta por um instante.
pub const CREATE_NO_WINDOW: u32 = 0x0800_0000;
/// Força UTF-8 no stdout para que nomes com acento não cheguem quebrados ao painel.
const PREAMBLE: &str = "$ErrorActionPreference='SilentlyContinue';[Console]::OutputEncoding=[Text.Encoding]::UTF8;";

/// Junta o preâmbulo a um corpo de script. `script` deve ser sempre uma constante de código.
pub fn script(body: &str) -> String {
    format!("{PREAMBLE}{body}")
}

fn run_powershell(args: &[&str]) -> Result<String, String> {
    let mut command = Command::new("powershell.exe");
    command.args(args);
    command
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(CREATE_NO_WINDOW);
    }

    let output = command
        .output()
        .map_err(|_| "Não foi possível consultar o Windows neste computador".to_string())?;
    if !output.status.success() {
        return Err("O Windows recusou a consulta de sistema".to_string());
    }
    let text = String::from_utf8_lossy(&output.stdout)
        .trim()
        .trim_start_matches('\u{FEFF}')
        .to_string();
    if text.is_empty() {
        return Err("O Windows não devolveu nenhum dado".to_string());
    }
    Ok(text)
}

pub fn run_json(script: &str) -> Result<serde_json::Value, String> {
    let text = run_powershell(&[
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-WindowStyle",
        "Hidden",
        "-Command",
        script,
    ])?;
    serde_json::from_str(&text).map_err(|_| "A resposta do Windows veio em formato inesperado".to_string())
}

/// Executa um arquivo .ps1 gerado a partir de uma constante de código. Usado quando o script
/// precisa se auto-elevar (`$PSCommandPath` só existe no modo -File).
pub fn run_file_json(path: &std::path::Path, extra_args: &[&str]) -> Result<serde_json::Value, String> {
    let mut args: Vec<&str> = vec![
        "-NoProfile",
        "-NonInteractive",
        "-ExecutionPolicy",
        "Bypass",
        "-WindowStyle",
        "Hidden",
        "-File",
    ];
    let path_text = path.to_string_lossy();
    args.push(&path_text);
    args.extend_from_slice(extra_args);

    let text = run_powershell(&args)?;
    serde_json::from_str(&text).map_err(|_| "A resposta do Windows veio em formato inesperado".to_string())
}

/// Inicia um programa oculto e desvinculado (abrir FiveM). Não espera terminar: quem chama
/// precisa devolver a interface para o usuário imediatamente.
pub fn spawn_detached(program: &str, args: &[&str]) -> Result<(), String> {
    let mut command = Command::new(program);
    command
        .args(args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());

    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(CREATE_NO_WINDOW);
    }

    command
        .spawn()
        .map_err(|_| "Não foi possível iniciar a tarefa no Windows".to_string())?;
    Ok(())
}
