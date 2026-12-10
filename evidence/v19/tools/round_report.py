"""Gera docs/v19/rodadas/rN.md a partir da evidência executada.

Uso: python evidence/v19/tools/round_report.py N
Lê evidence/v19/rN/results.json (teste antes do lote, se existir), evidence/v19/rN/gate.json
(depois do lote) e evidence/v19/rN/notes.md (triagem e o que foi feito, escrito na rodada).
O placar acumulado é recalculado a partir de todos os gate.json anteriores.
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
EV = os.path.join(ROOT, 'evidence', 'v19')
NICHES = ['barbearia', 'floricultura', 'lanchonete', 'moda', 'oficina', 'padaria', 'petshop']


def load(n, name):
    p = os.path.join(EV, f'r{n}', name)
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else None


def avg(xs):
    return round(sum(xs) / len(xs), 1) if xs else None


def by_niche(results):
    out = {n: {'cliente': [], 'empreendedor': []} for n in NICHES}
    for r in results:
        out[r['niche']][r['kind']].append(r['score'])
    return {n: (avg(v['cliente']), avg(v['empreendedor'])) for n, v in out.items()}


def sev_count(results):
    c = {'P0': 0, 'P1': 0, 'P2': 0, 'P3': 0}
    for r in results:
        for f in r['f']:
            c[f[0]] += 1
    return c


def main(n):
    gate = load(n, 'gate.json')
    if not gate:
        sys.exit(f'sem evidence/v19/r{n}/gate.json')
    before = load(n, 'results.json')
    notes_p = os.path.join(EV, f'r{n}', 'notes.md')
    notes = open(notes_p, encoding='utf-8').read().strip() if os.path.exists(notes_p) else '_Sem notas._'
    res = gate['results']
    lines = [f'# Rodada {n}', '',
             f'> Personas simuladas (ver `docs/v19/personas.md`). Evidência: `evidence/v19/r{n}/` (JSON executado em {gate["at"][:16].replace("T", " ")} UTC).', '',
             notes, '',
             '## Notas por persona (depois do lote)', '',
             '| Persona | Nicho | Tela | Nota | Cliques | Tempo | Achados abertos |',
             '|---|---|---|---|---|---|---|']
    for r in res:
        f = '; '.join(f'{x[0]} {x[1]}: {x[3]}' for x in r['f']) or '—'
        lines.append(f"| {r['id']} | {r['niche']} | {r['w']}px | **{r['score']}** | {r['m']['clicks']} | {r['m']['ms'] / 1000:.1f}s | {f} |")
    g = gate.get('gate') or {}
    fails = {k: v for k, v in g.items() if v != 'ok'}
    lines += ['', f"## Gate de regressão: {len(g) - len(fails)}/{len(g)} combinações nicho × largura sem problema", '']
    lines += [f'- ❌ {k}: {v}' for k, v in fails.items()] or ['- Nenhuma regressão (overflow, rolagem horizontal ou erro de JS).']
    # placar acumulado
    lines += ['', '## Placar acumulado (média cliente / empreendedor)', '',
              '| Rodada | ' + ' | '.join(NICHES) + ' | P0 | P1 |', '|---' * (len(NICHES) + 3) + '|']
    for k in range(1, n + 1):
        for label, name in (('antes', 'results.json'), ('', 'gate.json')):
            d = load(k, name)
            if not d or (label and k != n and k != 1):
                continue
            bn = by_niche(d['results'])
            s = sev_count(d['results'])
            cells = ' | '.join(f'{c if c is not None else "—"} / {e if e is not None else "—"}' for c, e in (bn[x] for x in NICHES))
            lines.append(f"| r{k}{' (' + label + ')' if label else ''} | {cells} | {s['P0']} | {s['P1']} |")
    s = sev_count(res)
    lines += ['', f"**Abertos ao fim da rodada:** P0 = {s['P0']} · P1 = {s['P1']} · P2 = {s['P2']} · P3 = {s['P3']}.", '']
    os.makedirs(os.path.join(ROOT, 'docs', 'v19', 'rodadas'), exist_ok=True)
    out = os.path.join(ROOT, 'docs', 'v19', 'rodadas', f'r{n}.md')
    open(out, 'w', encoding='utf-8').write('\n'.join(lines))
    print(out, s)


if __name__ == '__main__':
    main(int(sys.argv[1]))
