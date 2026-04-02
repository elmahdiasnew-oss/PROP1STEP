import { useState, useEffect } from "react";

const defaultInputs = {
  challengeFee: 50,
  accountSize: 10000,
  phase1Target: 10,
  phase1DD: 6,
  riskPerTrade: 200,
  personalRiskStage1: 25,
  personalRiskStage2: 25,
  payoutSplit: 80,
};

function calc(inputs) {
  const {
    challengeFee,
    accountSize,
    phase1Target,
    phase1DD,
    riskPerTrade,
    personalRiskStage1,
    personalRiskStage2,
    payoutSplit,
  } = inputs;

  const p1TargetAmt = (phase1Target / 100) * accountSize;
  const p1DDAmt = (phase1DD / 100) * accountSize;

  const p1WinRounds = Math.ceil(p1TargetAmt / riskPerTrade);
  const p1LoseRounds = Math.ceil(p1DDAmt / riskPerTrade);

  // ── STAGE 1: Challenge vs Personal ──
  // Scenario A: Challenge loses → personal wins p1LoseRounds trades
  const s1A_personalWins = p1LoseRounds * personalRiskStage1;
  const s1A_net = s1A_personalWins - challengeFee;
  const rec1 = challengeFee / p1LoseRounds;

  // Scenario B: Challenge passes → personal loses p1WinRounds trades
  const s1B_personalLoses = p1WinRounds * personalRiskStage1;
  const s1B_totalCost = challengeFee + s1B_personalLoses;

  // ── STAGE 2: Funded vs Personal ──
  const fundedPayout = (payoutSplit / 100) * p1TargetAmt;
  const fundedLoseRounds = p1LoseRounds;
  const rec2 = s1B_totalCost / fundedLoseRounds;

  // Scenario A: Funded loses → personal wins
  const s2A_personalWins = fundedLoseRounds * personalRiskStage2;
  const s2A_net = s2A_personalWins - s1B_totalCost;

  // Scenario B: Funded wins → personal loses → payout
  const s2B_personalLoses = fundedLoseRounds * personalRiskStage2;
  const s2B_net = fundedPayout + challengeFee - s1B_totalCost - s2B_personalLoses;

  const asymmetric = p1WinRounds > p1LoseRounds;

  return {
    p1TargetAmt, p1DDAmt, p1WinRounds, p1LoseRounds,
    s1A_personalWins, s1A_net, rec1,
    s1B_personalLoses, s1B_totalCost,
    fundedPayout, fundedLoseRounds, rec2,
    s2A_personalWins, s2A_net,
    s2B_personalLoses, s2B_net,
    asymmetric,
  };
}

function InputRow({ label, value, onChange, prefix = "$", suffix = "", step = 1 }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-white/5">
      <label className="text-white/60 text-sm">{label}</label>
      <div className="flex items-center gap-1">
        {prefix && <span className="text-white/30 text-sm">{prefix}</span>}
        <input
          type="number"
          value={value}
          min={0}
          step={step}
          onChange={e => onChange(Number(e.target.value))}
          className="w-24 bg-white/5 border border-white/10 rounded px-2 py-1 text-right text-white font-mono text-sm focus:outline-none focus:border-violet-400/50"
        />
        {suffix && <span className="text-white/30 text-sm">{suffix}</span>}
      </div>
    </div>
  );
}

function StageCard({ stage, children }) {
  return (
    <div className="rounded-xl border border-white/10 overflow-hidden mb-4">
      <div className="bg-white/5 px-4 py-2 border-b border-white/10">
        <span className="text-violet-400 font-bold text-sm tracking-widest uppercase">{stage}</span>
      </div>
      <div className="p-4 space-y-3">{children}</div>
    </div>
  );
}

function StatBox({ label, value, sub, color = "white" }) {
  const colors = { white: "text-white", amber: "text-amber-400", red: "text-red-400", green: "text-emerald-400", violet: "text-violet-400" };
  return (
    <div className="bg-white/5 rounded-lg p-3">
      <div className="text-white/40 text-xs mb-1">{label}</div>
      <div className={`font-bold font-mono ${colors[color]}`}>{value}</div>
      {sub && <div className="text-white/30 text-xs mt-0.5">{sub}</div>}
    </div>
  );
}

function Hint({ children }) {
  return (
    <div className="bg-violet-500/10 border border-violet-500/20 rounded-lg p-3 text-violet-300 text-xs">
      💡 {children}
    </div>
  );
}

function Scenario({ label, positive, items, outcome }) {
  return (
    <div className={`rounded-lg p-3 border ${positive ? "border-emerald-500/20 bg-emerald-500/5" : "border-red-500/20 bg-red-500/5"}`}>
      <div className="text-white/50 text-xs mb-2 uppercase tracking-wider">{label}</div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mb-2">
        {items.map((item, i) => (
          <div key={i} className="flex flex-col">
            <span className="text-white/40 text-xs">{item.label}</span>
            <span className={`font-mono text-sm font-bold ${item.pos ? "text-emerald-400" : item.neg ? "text-red-400" : "text-white/80"}`}>
              {item.value}
            </span>
          </div>
        ))}
      </div>
      <div className={`text-xs font-bold ${positive ? "text-emerald-400" : "text-yellow-400"}`}>→ {outcome}</div>
    </div>
  );
}

export default function App() {
  const [inputs, setInputs] = useState(defaultInputs);
  const [r, setR] = useState(calc(defaultInputs));

  useEffect(() => { setR(calc(inputs)); }, [inputs]);

  const set = (key) => (val) => setInputs(p => ({ ...p, [key]: val }));

  return (
    <div style={{ fontFamily: "'IBM Plex Mono', monospace", background: "#09080f", minHeight: "100vh" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;700&family=Syne:wght@700;800&display=swap');
        * { box-sizing: border-box; }
        input[type=number]::-webkit-inner-spin-button { opacity: 0.3; }
        .glow { box-shadow: 0 0 40px rgba(139,92,246,0.08); }
      `}</style>

      <div className="max-w-2xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="mb-8">
          <div className="text-violet-400 text-xs tracking-widest uppercase mb-1">Prop Firm — 1-Step</div>
          <h1 style={{ fontFamily: "Syne, sans-serif", fontSize: "2rem", fontWeight: 800, color: "white", lineHeight: 1.1 }}>
            1-Step Challenge vs<br />
            <span style={{ color: "#a78bfa" }}>Personal Account</span>
          </h1>
          <p className="text-white/30 text-sm mt-2">Pass once → Funded. No Phase 2.</p>
        </div>

        {/* Inputs */}
        <div className="rounded-xl border border-white/10 bg-white/2 p-4 mb-6 glow">
          <div className="text-white/40 text-xs uppercase tracking-widest mb-3">Parameters</div>
          <InputRow label="Challenge Fee" value={inputs.challengeFee} onChange={set("challengeFee")} />
          <InputRow label="Account Size" value={inputs.accountSize} onChange={set("accountSize")} />
          <InputRow label="Target" value={inputs.phase1Target} onChange={set("phase1Target")} prefix="" suffix="%" />
          <InputRow label="Max DD" value={inputs.phase1DD} onChange={set("phase1DD")} prefix="" suffix="%" />
          <InputRow label="Risk/Trade (challenge)" value={inputs.riskPerTrade} onChange={set("riskPerTrade")} />
          <InputRow label="Personal Risk/Trade — Stage 1" value={inputs.personalRiskStage1} onChange={set("personalRiskStage1")} />
          <InputRow label="Personal Risk/Trade — Stage 2" value={inputs.personalRiskStage2} onChange={set("personalRiskStage2")} />
          <InputRow label="Payout Split" value={inputs.payoutSplit} onChange={set("payoutSplit")} prefix="" suffix="%" />
        </div>

        {/* Asymmetry warning */}
        {r.asymmetric && (
          <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-3 text-orange-300 text-xs mb-4">
            ⚠️ Target ({inputs.phase1Target}%) needs <strong>{r.p1WinRounds} wins</strong> but DD ({inputs.phase1DD}%) only allows <strong>{r.p1LoseRounds} losses</strong>. Challenge needs more rounds to pass than it can absorb — hedge is asymmetric. Personal account recovers less in Scenario A than it risks in Scenario B.
          </div>
        )}

        {/* ── STAGE 1 ── */}
        <StageCard stage="Stage 1 — Challenge vs Personal">
          <div className="grid grid-cols-2 gap-2">
            <StatBox label="Target" value={`$${r.p1TargetAmt}`} sub={`passes after ${r.p1WinRounds} wins`} color="amber" />
            <StatBox label="Max DD" value={`$${r.p1DDAmt}`} sub={`breaches after ${r.p1LoseRounds} losses`} color="red" />
          </div>

          <Hint>
            To recover ${inputs.challengeFee} fee in Scenario A → personal risk = <strong>${r.rec1.toFixed(2)}/trade</strong> ({r.p1LoseRounds} rounds × ${r.rec1.toFixed(2)} = ${inputs.challengeFee})
          </Hint>

          <Scenario
            label="Scenario A — Challenge loses, Personal wins"
            positive={r.s1A_net >= 0}
            items={[
              { label: "Challenge loses", value: `${r.p1LoseRounds} rounds × $${inputs.riskPerTrade}`, neg: true },
              { label: "Personal wins", value: `${r.p1LoseRounds} × $${inputs.personalRiskStage1} = +$${r.s1A_personalWins.toFixed(0)}`, pos: true },
              { label: "Fee paid", value: `-$${inputs.challengeFee}`, neg: true },
              { label: "Net", value: `${r.s1A_net >= 0 ? "+" : ""}$${r.s1A_net.toFixed(0)}`, pos: r.s1A_net >= 0, neg: r.s1A_net < 0 },
            ]}
            outcome={r.s1A_net >= 0
              ? `Fee recovered ✅ — buy another challenge and repeat`
              : `Short $${Math.abs(r.s1A_net).toFixed(0)} — raise personal risk to $${r.rec1.toFixed(2)}/trade ⚠️`}
          />

          <Scenario
            label="Scenario B — Challenge passes, Personal loses"
            positive={true}
            items={[
              { label: "Challenge wins", value: `${r.p1WinRounds} rounds × $${inputs.riskPerTrade}`, pos: true },
              { label: "Personal loses", value: `${r.p1WinRounds} × $${inputs.personalRiskStage1} = -$${r.s1B_personalLoses.toFixed(0)}`, neg: true },
              { label: "Total cost so far", value: `-$${r.s1B_totalCost.toFixed(0)}` },
            ]}
            outcome={`Funded account unlocked ✅ → carry $${r.s1B_totalCost.toFixed(0)} cost into Stage 2`}
          />
        </StageCard>

        {/* ── STAGE 2 ── */}
        <StageCard stage="Stage 2 — Funded Account vs Personal">
          <div className="grid grid-cols-2 gap-2">
            <StatBox label="Funded Payout" value={`$${r.fundedPayout.toFixed(0)}`} sub={`${inputs.payoutSplit}% of $${r.p1TargetAmt}`} color="green" />
            <StatBox label="Costs Carried In" value={`$${r.s1B_totalCost.toFixed(0)}`} sub="fee + stage 1 personal loss" color="violet" />
          </div>

          <Hint>
            To recover all costs (${r.s1B_totalCost.toFixed(0)}) in Scenario A → personal risk = <strong>${r.rec2.toFixed(2)}/trade</strong> ({r.fundedLoseRounds} rounds × ${r.rec2.toFixed(2)} = ${r.s1B_totalCost.toFixed(0)})
          </Hint>

          <Scenario
            label="Scenario A — Funded loses, Personal wins"
            positive={r.s2A_net >= 0}
            items={[
              { label: "Funded loses", value: `${r.fundedLoseRounds} rounds × $${inputs.riskPerTrade}`, neg: true },
              { label: "Personal wins", value: `${r.fundedLoseRounds} × $${inputs.personalRiskStage2} = +$${r.s2A_personalWins.toFixed(0)}`, pos: true },
              { label: "Costs carried in", value: `-$${r.s1B_totalCost.toFixed(0)}`, neg: true },
              { label: "Net", value: `${r.s2A_net >= 0 ? "+" : ""}$${r.s2A_net.toFixed(0)}`, pos: r.s2A_net >= 0, neg: r.s2A_net < 0 },
            ]}
            outcome={r.s2A_net >= 0
              ? `Break even or better ✅`
              : `Short $${Math.abs(r.s2A_net).toFixed(0)} — raise personal risk to $${r.rec2.toFixed(2)}/trade ⚠️`}
          />

          <Scenario
            label="Scenario B — Funded wins, Personal loses"
            positive={r.s2B_net > 0}
            items={[
              { label: "Funded payout", value: `+$${r.fundedPayout.toFixed(0)}`, pos: true },
              { label: "Fee refunded", value: `+$${inputs.challengeFee}`, pos: true },
              { label: "Personal loses", value: `-$${r.s2B_personalLoses.toFixed(0)}`, neg: true },
              { label: "Costs carried in", value: `-$${r.s1B_totalCost.toFixed(0)}`, neg: true },
              { label: "Net ROI", value: `${r.s2B_net >= 0 ? "+" : ""}$${r.s2B_net.toFixed(0)}`, pos: r.s2B_net >= 0, neg: r.s2B_net < 0 },
            ]}
            outcome={r.s2B_net >= 0
              ? `Profitable exit ✅`
              : `Loss of $${Math.abs(r.s2B_net).toFixed(0)} — adjust personal risk ⚠️`}
          />
        </StageCard>

        {/* Summary */}
        <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-4 glow">
          <div className="text-violet-400 text-xs uppercase tracking-widest mb-3">Final Summary</div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-white/40 text-xs mb-1">Worst Case</div>
              <div className={`font-bold font-mono text-lg ${r.s2A_net >= 0 ? "text-white" : "text-red-400"}`}>
                {r.s2A_net >= 0 ? "Break even ✅" : `-$${Math.abs(r.s2A_net).toFixed(0)}`}
              </div>
              <div className="text-white/30 text-xs">Funded blows, personal recovers</div>
            </div>
            <div>
              <div className="text-white/40 text-xs mb-1">Best Case</div>
              <div className={`font-bold font-mono text-lg ${r.s2B_net >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                {r.s2B_net >= 0 ? "+" : ""}${r.s2B_net.toFixed(0)}
              </div>
              <div className="text-white/30 text-xs">on ${inputs.challengeFee} invested</div>
            </div>
          </div>
        </div>

        <div className="text-white/20 text-xs text-center mt-6">
          1-step challenge • Equal lot sizes • Same instrument
        </div>
      </div>
    </div>
  );
}
