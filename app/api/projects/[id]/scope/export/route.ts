import type { NextRequest } from 'next/server';
import { authError } from '@/lib/auth/http';
import { getSessionFromRequest } from '@/lib/auth/session';
import { listScopeGuard } from '@/lib/scope-guard/repo';
import { escapeHtml } from '@/lib/html';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getSessionFromRequest(request);
  if (!user || user.guest) return authError(401, 'unauthorized', 'Sign in to export Scope Guard.');
  const { id } = await context.params;
  const result = await listScopeGuard(id, user.id);
  if (!result.ok) return authError(result.status, result.status === 404 ? 'not_found' : 'forbidden', result.error);
  if (!result.baseline) return authError(409, 'invalid_state', 'Agree scope before exporting the final record.');

  const baseline = result.baseline;
  const totals = result.totals!;
  const money = (value: number) => `${baseline.currency} ${value.toFixed(2)}`;
  const rows = result.requests.map((item) => `
    <tr>
      <td>${escapeHtml(item.reference)}</td>
      <td>${escapeHtml(item.title)}</td>
      <td>${escapeHtml(item.affectedTopicLabel)}</td>
      <td>${item.status}</td>
      <td>${item.extraHours ? `${item.extraHours.min}-${item.extraHours.max}` : 'Awaiting estimate'}</td>
      <td>${item.extraCost ? `${money(item.extraCost.min)}–${money(item.extraCost.max)}` : 'Awaiting estimate'}</td>
      <td>${escapeHtml(item.decisionLog.map((entry) => `${entry.type}: ${entry.at}`).join('; '))}</td>
    </tr>
  `).join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Scope Record ${escapeHtml(result.project.id)}</title><style>
    body{font-family:Georgia,serif;color:#173f31;margin:32px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #b9c6b7;padding:8px;text-align:left;font-size:12px}th{background:#eef1e8}.summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.card{border:1px solid #b9c6b7;padding:12px}.status{font-weight:bold}@media print{body{margin:12mm}button{display:none}}</style></head>
    <body><h1>Final Scope Record</h1><p>Project: ${escapeHtml(result.project.id)} · ${escapeHtml(baseline.currency)} · Generated: ${escapeHtml(new Date().toISOString())}</p>
    <h2>Original agreed scope</h2><p>Baseline: ${escapeHtml(baseline.id)} · Version ${baseline.snapshotVersion} · Estimate version ${baseline.estimateVersion}</p>
    <ul>${baseline.requirements.map((item) => `<li>${escapeHtml(item.label)}</li>`).join('')}</ul>
    <h3>Original signers</h3><ul>${baseline.approvals.map((approval) => `<li>${escapeHtml(approval.role)}: ${escapeHtml(approval.typedName)} · ${escapeHtml(approval.approvedAt)}</li>`).join('')}</ul>
    <div class="summary"><div class="card"><strong>Original agreed estimate</strong><br>${money(totals.originalAgreed.cost[0])}–${money(totals.originalAgreed.cost[1])}</div><div class="card"><strong>Approved changes</strong><br>${money(totals.approvedChanges.cost[0])}–${money(totals.approvedChanges.cost[1])}</div><div class="card"><strong>Current agreed estimate</strong><br>${money(totals.currentAgreed.cost[0])}–${money(totals.currentAgreed.cost[1])}</div><div class="card"><strong>Pending not counted</strong><br>${money(totals.pendingPreview.cost[0] - totals.currentAgreed.cost[0])}–${money(totals.pendingPreview.cost[1] - totals.currentAgreed.cost[1])}</div></div>
    <h2>Changes since agreement</h2><table><thead><tr><th>Reference</th><th>Change</th><th>Affected topic</th><th>Status</th><th>Extra hours</th><th>Extra cost</th><th>Decision history</th></tr></thead><tbody>${rows}</tbody></table>
    <h2>Signatures (typed-name acknowledgements)</h2><p>These are authenticated account acknowledgements, not verified legal digital signatures.</p>
    ${result.requests.map((item) => `<h3>${escapeHtml(item.reference)} ${escapeHtml(item.title)}</h3><ul>${item.approvals.map((approval) => `<li>${escapeHtml(approval.role)}: ${escapeHtml(approval.typedName)} · ${escapeHtml(approval.approvedAt)} · version ${approval.requestVersion}</li>`).join('')}</ul>${item.declineReason ? `<p>Decline reason: ${escapeHtml(item.declineReason)}</p>` : ''}${item.status === 'pending' ? '<p>Pending — not included in totals.</p>' : ''}`).join('')}
    <h2>Full decision log</h2><ul>${result.requests.flatMap((item) => item.decisionLog.map((entry) => `<li>${escapeHtml(item.reference)} · ${escapeHtml(entry.type)} · ${escapeHtml(entry.actorRole)} · ${escapeHtml(entry.at)}${entry.note ? ` · ${escapeHtml(entry.note)}` : ''}</li>`)).join('')}</ul>
    <button onclick="window.print()">Print / Save PDF</button></body></html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'Content-Disposition': `inline; filename="scope-record-${result.project.id}.html"`,
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'",
    },
  });
}
