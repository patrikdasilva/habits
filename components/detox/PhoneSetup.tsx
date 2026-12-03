"use client";
import { Check, ChevronDown, Copy } from "lucide-react";
import Link from "next/link";
import { startTransition, useEffect, useState } from "react";
import { setPhoneStepDone } from "@/lib/actions/intent";
import {
  PHONE_STEP_TOTAL, SHORTCUT_APPS, friendlyApp, gateUrl, reasonLabel, shiftTime, type OpenStats,
} from "@/lib/intent";
import { cx } from "@/lib/cx";
import { useUI } from "../Providers";
import { Card, PageHeader, ProgressBar, SectionTitle, Segmented } from "../ui";

type Platform = "ios" | "android";
const PLATFORM_KEY = "phone_platform";

interface Step {
  id: string;
  title: string;
  why: string;
  ios: string[];
  android: string[];
  tip?: { ios?: string; android?: string };
}

function buildSteps(wake: string, sleep: string): Step[] {
  const morning = `${wake} às ${shiftTime(wake, 60)}`;
  const night = `${shiftTime(sleep, -120)} às ${wake}`;
  return [
    {
      id: "cinza",
      title: "Tela em preto e branco",
      why: "Sem cor, o celular fica bem menos atraente. Feeds e notificações perdem o brilho.",
      ios: [
        "Abra Ajustes › Acessibilidade › Tela e Tamanho do Texto › Filtros de Cor.",
        "Ative Filtros de Cor e escolha Tons de Cinza.",
        "Depois vá em Ajustes › Acessibilidade › Atalho de Acessibilidade e marque Filtros de Cor.",
      ],
      android: [
        "Samsung: Ajustes › Bem-estar digital e controles parentais › Modo hora de dormir › Tela em escala de cinza.",
        "Pixel e outros: Ajustes › Acessibilidade › Correção de cor › Usar correção de cor e escolha Escala de cinza.",
        "Se não achar, ative Opções do desenvolvedor › Simular espaço de cores › Monocromacia.",
      ],
      tip: {
        ios: "Com o atalho, triplo clique no botão lateral (ou Início) liga e desliga o cinza. Dá para ver foto em cor só quando precisar.",
        android: "No Bem-estar digital, o modo hora de dormir liga o cinza sozinho no horário que você escolher.",
      },
    },
    {
      id: "notificacoes",
      title: "Notificações só de pessoas",
      why: "Notificação é o celular te puxando. Deixe só o que vem de gente ou é urgente de verdade.",
      ios: [
        "Ajustes › Notificações. Percorra a lista de apps.",
        "Desligue Permitir Notificações em redes sociais, lojas, delivery, jogos e notícias.",
        "Mantenha mensagens, ligações, banco e agenda.",
      ],
      android: [
        "Ajustes › Notificações › Notificações de apps (ou Apps › cada app › Notificações).",
        "Desligue redes sociais, lojas, delivery, jogos e notícias.",
        "Mantenha mensagens, ligações, banco e agenda.",
      ],
      tip: { ios: "Na WhatsApp e no Instagram, desligue também as bolinhas vermelhas (Ícone do Selo)." },
    },
    {
      id: "tela-inicial",
      title: "Tela inicial só com ferramentas",
      why: "Se o app de rede social não está à vista, abrir deixa de ser reflexo.",
      ios: [
        "Segure um espaço vazio da tela inicial e tire as redes sociais da primeira página.",
        "Ou mande para a Biblioteca de Apps: segure o ícone › Remover App › Remover da Tela de Início.",
        "Deixe na primeira tela só ferramentas: mapas, banco, agenda, notas, este app.",
      ],
      android: [
        "Segure o ícone do app › Remover da tela inicial (ele continua na gaveta de apps).",
        "Se quiser, esconda também da gaveta: Ajustes da tela inicial › Ocultar apps (Samsung).",
        "Deixe na primeira tela só ferramentas: mapas, banco, agenda, notas, este app.",
      ],
    },
    {
      id: "apps",
      title: "Deletar redes ou usar só no computador",
      why: "A forma mais forte de cortar o hábito é tornar o acesso trabalhoso.",
      ios: [
        "Segure o ícone › Remover App › Apagar App.",
        "Se precisar da rede, use o navegador do computador ou saia da conta depois de cada uso.",
      ],
      android: [
        "Segure o ícone › Desinstalar (ou Ajustes › Apps › o app › Desinstalar).",
        "Se precisar da rede, use o computador. No celular, use a versão web só quando for necessário.",
      ],
      tip: { android: "Não quer apagar tudo? Comece só pelo app que mais te consome." },
    },
    {
      id: "limites",
      title: "Limites de apps (1h no máximo)",
      why: "Um limite diário transforma o infinito em algo com fim.",
      ios: [
        "Ajustes › Tempo de Uso › Limites de Apps › Adicionar Limite.",
        "Escolha a categoria Redes Sociais (e Entretenimento, se quiser) e defina 1 hora.",
        "Ative Bloquear no Fim do Limite. Defina um código do Tempo de Uso que outra pessoa guarde, se precisar de ajuda.",
      ],
      android: [
        "Ajustes › Bem-estar digital e controles parentais › Painel.",
        "Toque na ampulheta ao lado do app e escolha o timer, 1 hora por dia.",
        "Quando o tempo acabar, o app fica pausado até a meia-noite.",
      ],
    },
    {
      id: "foco",
      title: "Foco / Não perturbe programado",
      why: `Pelos seus horários: de manhã (${morning}) e à noite (${night}) o celular fica em silêncio.`,
      ios: [
        "Ajustes › Foco › Não Perturbe (ou crie um Foco novo).",
        `Em Programar, crie um para ${morning} e outro para ${night}.`,
        "Em Pessoas, permita só quem importa. Em Apps, deixe só o essencial.",
      ],
      android: [
        "Ajustes › Notificações › Não perturbe (ou Modos e rotinas › Modos, na Samsung).",
        `Em Programações, crie uma para ${morning} e outra para ${night}.`,
        "Permita só ligações e mensagens de favoritos.",
      ],
      tip: { ios: "Dá para ajustar os horários em Rotina e regras, na tela Foco, e voltar aqui." },
    },
    {
      id: "carregador",
      title: "Carregador fora do quarto + despertador longe da cama",
      why: "O celular na cabeceira é o primeiro e o último vício do dia.",
      ios: [
        "Leve o carregador para a sala ou o corredor.",
        "Compre um despertador simples (uns R$ 30). Se for usar o celular, deixe do outro lado do quarto.",
        "Em Relógio › Alarme, use um toque suave em vez de abrir o celular para ver horas.",
      ],
      android: [
        "Leve o carregador para a sala ou o corredor.",
        "Compre um despertador simples (uns R$ 30). Se for usar o celular, deixe do outro lado do quarto.",
        "Ative o modo hora de dormir para a tela apagar e ficar em silêncio sozinha.",
      ],
    },
  ];
}

function useCopy() {
  const { toast } = useUI();
  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Link copiado", "success");
    } catch {
      toast("Não consegui copiar. Selecione o link e copie à mão.", "error");
    }
  };
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="space-y-2 text-sm text-muted">
      {items.map((s, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[11px] font-bold text-accent">{i + 1}</span>
          <span>{s}</span>
        </li>
      ))}
    </ol>
  );
}

function IosSteps({ app }: { app: string }) {
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-sm font-semibold text-text">Jeito recomendado: ícone de intenção (sem loop)</p>
        <Steps
          items={[
            "Abra o app Atalhos (se não tiver, baixe “Atalhos”, da Apple, na App Store). Fique na aba Atalhos, embaixo.",
            "Toque no + (canto superior direito). Toque em Adicionar Ação, busque “Abrir URLs” e toque nela.",
            "Toque em “URL” dentro da ação e cole o link copiado acima.",
            `Toque no nome do atalho no topo › Renomear › “${app}”. Depois toque na seta/menu do nome › Adicionar à Tela de Início (dá para escolher ícone).`,
            `Na Tela de Início, segure o ícone original do ${app} › Remover App › Remover da Tela de Início (ele continua na Biblioteca de Apps). Coloque o atalho no lugar.`,
            `Agora, ao tocar no ícone, abre a pergunta “Pra quê?”. Escolhendo o tempo, o botão “Abrir o ${app}” leva direto ao app.`,
          ]}
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-text">Alternativa: automação ao abrir o app</p>
        <Steps
          items={[
            "Atalhos › aba Automação (embaixo) › Nova Automação, ou + no canto superior direito se já tiver alguma.",
            "Na lista de gatilhos, role até a seção com App (ou use a busca no topo) e toque em App.",
            `Toque em Escolher, marque o ${app} e toque em OK. Deixe marcado “Está Aberto”.`,
            "Ainda nessa tela, escolha “Executar Após Confirmação” e toque em Seguinte. (Veja o aviso abaixo sobre “Executar Imediatamente”.)",
            "Toque em Nova Automação em Branco › Adicionar Ação › busque “Abrir URLs”, cole o link e toque em OK.",
          ]}
        />
        <p className="mt-2 rounded-xl bg-surface-2/50 p-3 text-xs text-muted">
          Com “Executar Imediatamente” o iPhone roda a automação toda vez que você entra no app, inclusive ao voltar da página “Pra quê?”: vira um loop.
          Com “Executar Após Confirmação” aparece um aviso no topo ao abrir o app; toque nele quando quiser a pausa. Por isso o ícone de intenção acima é o mais
          firme. Em iOS 16 ou anterior, o caminho é Automação › Criar Automação Pessoal, e no fim desligue “Perguntar Antes de Executar”.
        </p>
      </div>
      <p className="text-xs text-muted/80">
        O link abre no Safari. Na primeira vez, entre com a sua senha lá; o login fica guardado.
      </p>
    </div>
  );
}

function GateLinks({ platform }: { platform: Platform }) {
  const copy = useCopy();
  const [origin, setOrigin] = useState("https://seu-app.exemplo");
  const [appId, setAppId] = useState<string>(SHORTCUT_APPS[0].id);
  useEffect(() => setOrigin(window.location.origin), []);
  const url = gateUrl(origin, appId);
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">
        Este app não consegue bloquear outros apps. Mas o celular pode abrir esta página toda vez que você abrir uma rede social. Use o link do app:
      </p>
      <div className="flex flex-wrap gap-1.5">
        {SHORTCUT_APPS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setAppId(a.id)}
            aria-pressed={appId === a.id}
            className={cx(
              "min-h-8 rounded-full px-3 text-xs font-medium transition",
              appId === a.id ? "bg-accent text-bg" : "bg-surface-2 text-muted hover:text-text",
            )}
          >
            {a.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-bg/60 p-2 pl-3 ring-1 ring-surface-2/60">
        <code className="min-w-0 flex-1 break-all text-xs text-text">{url}</code>
        <button
          type="button"
          onClick={() => copy(url)}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg bg-surface-2 px-3 text-xs font-semibold transition hover:brightness-125 active:scale-95"
        >
          <Copy size={14} aria-hidden /> Copiar
        </button>
      </div>
      {platform === "ios" ? (
        <IosSteps app={friendlyApp(appId)} />
      ) : (
        <Steps
          items={[
            "MacroDroid (grátis, na Play Store): Adicionar Macro › Gatilho › Aplicações › Aplicação Aberta, e escolha o app.",
            "Em Ação, escolha Aplicações › Abrir Site/URL e cole o link copiado acima.",
            "Salve a macro e conceda as permissões que o MacroDroid pedir (sobrepor outros apps e economia de bateria sem restrição).",
            "Samsung: dá para usar Modos e rotinas (Bixby Routines): Se › Aplicativo aberto, Então › Abrir link / Abrir app, escolhendo o navegador com o link.",
            "Repita para cada app, trocando o link.",
          ]}
        />
      )}
      <p className="text-xs text-muted/80">
        Dica: instale este site na tela inicial (Adicionar à Tela de Início) para a página abrir como app.
      </p>
    </div>
  );
}

export function PhoneSetup({
  initialDone, wake, sleep, stats,
}: { initialDone: string[]; wake: string; sleep: string; stats: OpenStats }) {
  const { toast } = useUI();
  const [platform, setPlatform] = useState<Platform>("ios");
  const [done, setDone] = useState(initialDone);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    try {
      const v = localStorage.getItem(PLATFORM_KEY);
      if (v === "ios" || v === "android") setPlatform(v);
      else if (/android/i.test(navigator.userAgent)) setPlatform("android");
    } catch {
      /* sem storage */
    }
  }, []);

  const choose = (p: Platform) => {
    setPlatform(p);
    try {
      localStorage.setItem(PLATFORM_KEY, p);
    } catch {
      /* ignora */
    }
  };

  const steps = buildSteps(wake, sleep);
  const toggle = (id: string) => {
    const next = !done.includes(id);
    const prev = done;
    setDone(next ? [...done, id] : done.filter((x) => x !== id));
    startTransition(async () => {
      const r = await setPhoneStepDone(id, next);
      if (r.ok) setDone(r.done);
      else {
        setDone(prev);
        toast(r.error, "error");
      }
    });
  };

  const count = done.length;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Arrume o celular" subtitle="Uma vez só. Depois ele trabalha por você." />
      <Link href="/foco" className="-mt-3 mb-4 inline-block text-sm text-accent">‹ Voltar para o Foco</Link>

      <div className="mb-5 space-y-3">
        <div>
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="font-medium">Progresso</span>
            <span className="tabular-nums text-muted">{count}/{PHONE_STEP_TOTAL}</span>
          </div>
          <ProgressBar value={count / PHONE_STEP_TOTAL} />
        </div>
        <Segmented<Platform>
          value={platform}
          onChange={choose}
          options={[{ value: "ios", label: "iPhone" }, { value: "android", label: "Android" }]}
        />
      </div>

      <ul className="flex flex-col gap-2.5">
        {steps.map((s, i) => {
          const isDone = done.includes(s.id);
          const isOpen = open === s.id;
          const tip = s.tip?.[platform];
          return (
            <li key={s.id} className="rounded-2xl bg-surface ring-1 ring-surface-2/60">
              <div className="flex items-center gap-3 p-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`${isDone ? "Desmarcar" : "Marcar como feito"}: ${s.title}`}
                  onClick={() => toggle(s.id)}
                  className={cx(
                    "flex size-8 shrink-0 items-center justify-center rounded-full ring-2 transition active:scale-90",
                    isDone ? "bg-accent text-bg ring-accent" : "ring-surface-2 text-transparent hover:ring-accent/60",
                  )}
                >
                  <Check size={16} strokeWidth={3} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : s.id)}
                  className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span className={cx("min-w-0 flex-1 font-semibold leading-tight", isDone && "text-muted line-through")}>
                    {i + 1}. {s.title}
                  </span>
                  <ChevronDown size={18} className={cx("shrink-0 text-muted transition", isOpen && "rotate-180")} aria-hidden />
                </button>
              </div>
              {isOpen && (
                <div className="space-y-3 border-t border-surface-2/60 px-4 pb-4 pt-3">
                  <p className="text-sm">{s.why}</p>
                  <Steps items={platform === "ios" ? s.ios : s.android} />
                  {tip && <p className="rounded-xl bg-surface-2/60 p-3 text-xs text-muted">Dica: {tip}</p>}
                </div>
              )}
            </li>
          );
        })}

        {(() => {
          const id = "automacao";
          const isDone = done.includes(id);
          const isOpen = open === id;
          return (
            <li className="rounded-2xl bg-surface ring-1 ring-surface-2/60">
              <div className="flex items-center gap-3 p-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={`${isDone ? "Desmarcar" : "Marcar como feito"}: Automação Pra quê?`}
                  onClick={() => toggle(id)}
                  className={cx(
                    "flex size-8 shrink-0 items-center justify-center rounded-full ring-2 transition active:scale-90",
                    isDone ? "bg-accent text-bg ring-accent" : "ring-surface-2 text-transparent hover:ring-accent/60",
                  )}
                >
                  <Check size={16} strokeWidth={3} aria-hidden />
                </button>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpen(isOpen ? null : id)}
                  className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <span className={cx("min-w-0 flex-1 font-semibold leading-tight", isDone && "text-muted line-through")}>
                    8. Automação “Pra quê?”
                  </span>
                  <ChevronDown size={18} className={cx("shrink-0 text-muted transition", isOpen && "rotate-180")} aria-hidden />
                </button>
              </div>
              {isOpen && (
                <div className="border-t border-surface-2/60 px-4 pb-4 pt-3">
                  <GateLinks platform={platform} />
                </div>
              )}
            </li>
          );
        })()}
      </ul>

      <section className="mt-8">
        <SectionTitle right={<span className="text-xs text-muted">últimos 7 dias</span>}>Aberturas de apps</SectionTitle>
        {stats.total === 0 ? (
          <Card className="text-sm text-muted">
            Nenhuma abertura registrada ainda. Quando a automação do passo 8 estiver ativa, o resumo aparece aqui.
          </Card>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-2xl bg-surface p-3 ring-1 ring-surface-2/60">
                <p className="text-xl font-bold tabular-nums">{stats.total}</p>
                <p className="text-xs text-muted">aberturas</p>
              </div>
              <div className="rounded-2xl bg-surface p-3 ring-1 ring-surface-2/60">
                <p className="text-xl font-bold tabular-nums">{stats.gaveUp}</p>
                <p className="text-xs text-muted">desistências</p>
              </div>
            </div>
            <Card>
              <p className="mb-2 text-sm font-medium">Motivos mais comuns</p>
              {stats.reasons.length ? (
                <ul className="space-y-1 text-sm text-muted">
                  {stats.reasons.slice(0, 5).map((r) => (
                    <li key={r.reason} className="flex justify-between"><span>{reasonLabel(r.reason)}</span><span className="tabular-nums">{r.n}</span></li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted">Sem motivos registrados.</p>
              )}
            </Card>
            <Card>
              <p className="mb-2 text-sm font-medium">Por app</p>
              <ul className="space-y-1 text-sm text-muted">
                {stats.apps.map((a) => (
                  <li key={a.app} className="flex justify-between"><span>{friendlyApp(a.app)}</span><span className="tabular-nums">{a.n}</span></li>
                ))}
              </ul>
            </Card>
          </div>
        )}
      </section>
    </div>
  );
}
