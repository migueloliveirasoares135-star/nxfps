import GameProfiles from "./GameProfiles";
import { useI18n } from "@/i18n/core";

export default function GamesPage({
  onNotify,
}: {
  onNotify: (title: string, body: string) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="client-content module-content">
      <section className="module-heading">
        <div>
          <div className="client-kicker">{t("JOGOS / OTIMIZAÇÃO")}</div>
          <h1>
            {t("Configurar jogos")}
            <span>.</span>
          </h1>
          <p>
            {t(
              "Escolha o jogo e otimize com um clique. O painel aplica só o que importa para cada um."
            )}
          </p>
        </div>
      </section>

      <GameProfiles onNotify={onNotify} />
    </div>
  );
}
