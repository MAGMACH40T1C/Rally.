// Export my hours as a PDF for a school counselor: total hours, places, dates and
// how each entry was checked (sponsor confirmation or signed hours sheet), plus a
// code the counselor can check at /r/<code>.
// The real name typed here stays on this phone (it's only printed on the PDF).
import { useEffect, useState } from 'react';
import { Platform, ScrollView, Text, TextInput, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Button, C, Chip, GradientCard, Header, Icon, IconText, Note, s } from '../ui';
import { FadeIn, success, warn } from '../feel';
import { accountCall } from '../account';
import { getPlace } from '../data/places';
import { t } from '../i18n';

const NAME_KEY = 'rally.reportname.v1';
const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const niceLong = (iso) => (iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '');

// Website: print just the report (not the app) from a hidden frame.
function printOnWeb(html) {
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  frame.onload = () => {
    try {
      frame.contentWindow.focus();
      frame.contentWindow.print();
    } finally {
      setTimeout(() => frame.remove(), 60000);
    }
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}

export function reportHtml(r, url, name, school, colors) {
  const rows = r.entries
    .map(
      (e) => `<tr><td>${esc(niceLong(e.date))}</td><td><b>${esc(e.place)}</b><br><span class="k">${esc(getPlace(e.kind)?.short || 'Other')}</span></td><td class="n">${esc(e.hours)}</td><td>${
        e.how === 'sponsor'
          ? `<span class="ok">✔ Confirmed by organization</span><br><span class="k">${esc(e.org || '')}${e.orgDomain ? ` · verified ${esc(e.orgDomain)}` : ''}</span>`
          : `<span class="sh">Signed hours sheet</span><br><span class="k">${e.org ? `${esc(e.org)} · ` : ''}checked by Rally</span>`
      }</td></tr>`
    )
    .join('');
  const made = new Date(r.created).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const period = r.from ? `${niceLong(r.from)} – ${niceLong(new Date(r.created).toISOString().slice(0, 10))}` : 'All volunteer hours';
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Volunteer hours report</title>
<style>@page{margin:18mm 14mm}body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#1F1915;font-size:12px}
.top{background:linear-gradient(135deg,${colors.join(',')});color:#fff;border-radius:12px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center}
.top h1{margin:0;font-size:22px}.top .b{font-size:26px;font-weight:900}
.who{margin:16px 0 6px;font-size:13px;line-height:1.6}.boxes{display:flex;gap:10px;margin:12px 0 16px}
.box{flex:1;border:1px solid #F0E6DD;border-radius:10px;padding:10px 12px}.box .v{font-size:24px;font-weight:900}.box .l{color:#6B6058;font-size:11px;text-transform:uppercase;letter-spacing:.5px}
table{width:100%;border-collapse:collapse}th{text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:.5px;color:#6B6058;border-bottom:2px solid #F0E6DD;padding:6px}
td{padding:7px 6px;border-bottom:1px solid #F0E6DD;vertical-align:top}.n{text-align:right;font-weight:800;font-size:13px}.k{color:#6B6058;font-size:10.5px}.ok{color:#2E7D4F;font-weight:700}.sh{color:#B53A1C;font-weight:700}
tfoot td{font-weight:900;font-size:14px;border-bottom:0}.verify{margin-top:16px;background:#FDEDE7;border-radius:10px;padding:10px 12px;line-height:1.5}
.sign{display:flex;gap:30px;margin-top:26px}.sign div{flex:1;border-top:1px solid #1F1915;padding-top:4px;color:#6B6058;font-size:11px}
.small{color:#6B6058;font-size:10px;margin-top:14px;line-height:1.4}</style></head><body>
<div class="top"><div><h1>Volunteer Hours Report</h1><div>${esc(period)}</div></div><div class="b">Rally</div></div>
<div class="who">${name ? `<b>Student:</b> ${esc(name)}<br>` : ''}${school ? `<b>School:</b> ${esc(school)}<br>` : ''}<b>Rally nickname:</b> ${esc(r.nickname)}<br><b>Report made:</b> ${esc(made)}</div>
<div class="boxes"><div class="box"><div class="v">${esc(r.total)}</div><div class="l">Total hours</div></div><div class="box"><div class="v">${r.entries.length}</div><div class="l">Entries</div></div><div class="box"><div class="v">${r.confirmed}</div><div class="l">Confirmed by organizations</div></div></div>
<table><thead><tr><th>Date</th><th>Place</th><th style="text-align:right">Hours</th><th>How it was checked</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No hours in this period.</td></tr>'}</tbody>
<tfoot><tr><td colspan="2">Total</td><td class="n">${esc(r.total)}</td><td></td></tr></tfoot></table>
<div class="verify"><b>Check this report:</b> ${url ? `open <b>${esc(url)}</b>` : `report code <b>${esc(r.code)}</b>`} to see Rally’s saved copy. If the numbers match, this report wasn’t changed.</div>
<div class="sign"><div>Counselor signature</div><div>Date</div></div>
<div class="small">Rally is a student’s volunteer-hours tracker. Hours come from signed hours sheets (checked by Rally’s AI) or from verified organizations confirming them. Each school or service-learning program decides which hours count and may still require its own forms.</div>
</body></html>`;
}

export default function HoursReportScreen({ account, goBack }) {
  const [name, setName] = useState('');
  const [school, setSchool] = useState('');
  const [range, setRange] = useState('school');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const [last, setLast] = useState(null);

  useEffect(() => {
    AsyncStorage.getItem(NAME_KEY)
      .then((v) => {
        if (v) {
          const o = JSON.parse(v);
          setName(o.name || '');
          setSchool(o.school || '');
        }
      })
      .catch(() => {});
  }, []);

  async function make() {
    setBusy(true);
    setMsg(null);
    AsyncStorage.setItem(NAME_KEY, JSON.stringify({ name: name.trim(), school: school.trim() })).catch(() => {});
    const r = await accountCall('hours-report', { range });
    if (r.status !== 'ok') {
      setBusy(false);
      warn();
      return setMsg({ tone: 'danger', text: r.message || t('Something went wrong. Please try again.') });
    }
    setLast(r);
    const html = reportHtml(r.report, r.url, name.trim(), school.trim(), C.grad);
    try {
      if (Platform.OS === 'web') {
        printOnWeb(html); // the browser's print window has "Save as PDF"
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: t('Volunteer hours report') });
        else await Print.printAsync({ uri });
      }
      success();
      setMsg({ tone: 'good', text: t('Your report is ready. Send it to your counselor, or print it.') });
    } catch (e) {
      setMsg({ tone: 'danger', text: t('Couldn’t make the PDF: {m}', { m: e.message }) });
    }
    setBusy(false);
  }

  return (
    <View style={s.screen}>
      <Header title={t('Hours report (PDF)')} subtitle={t('For your school counselor or service-learning program.')} onBack={goBack} />
      <ScrollView contentContainerStyle={s.pad} keyboardShouldPersistTaps="handled">
        <FadeIn>
          <GradientCard>
            <Icon name="document-text" size={30} color="#fff" />
            <Text style={[s.heroTitle, { marginTop: 6 }]}>{t('{n} hours so far', { n: account.hours })}</Text>
            <Text style={s.heroText}>{t('The PDF lists every entry: date, place, hours, and whether a verified organization confirmed it or it came from a signed hours sheet.')}</Text>
          </GradientCard>
        </FadeIn>
        <FadeIn index={1}>
          <Text style={[s.section, { marginBottom: 10 }]}>{t('Which hours?')}</Text>
          <View style={s.chips}>
            <Chip label={t('This school year')} selected={range === 'school'} onPress={() => setRange('school')} />
            <Chip label={t('Last 12 months')} selected={range === '12m'} onPress={() => setRange('12m')} />
            <Chip label={t('All time')} selected={range === 'all'} onPress={() => setRange('all')} />
          </View>
          <Text style={s.label}>{t('Your name for the report (optional)')}</Text>
          <TextInput value={name} onChangeText={setName} placeholder={t('First and last name')} placeholderTextColor={C.faint} maxLength={60} style={s.input} accessibilityLabel={t('Your name for the report (optional)')} />
          <Text style={s.label}>{t('School (optional)')}</Text>
          <TextInput value={school} onChangeText={setSchool} placeholder={t('School name')} placeholderTextColor={C.faint} maxLength={80} style={s.input} accessibilityLabel={t('School (optional)')} />
          <IconText icon="lock-closed-outline" text={t('Your name and school stay on this phone. They’re only printed on the PDF — Rally never saves them.')} size={12.5} style={{ marginTop: 6 }} />
          {msg ? <View style={{ marginTop: 12 }}><Note tone={msg.tone} icon={msg.tone === 'good' ? 'checkmark-circle' : 'alert-circle'} text={msg.text} /></View> : null}
          <Button title={busy ? t('Making your PDF...') : t('Make my PDF')} icon="download-outline" onPress={make} loading={busy} disabled={busy} />
          {last ? (
            <View style={[s.card, { marginTop: 12 }]}>
              <Text style={{ fontWeight: '800', color: C.ink }}>{t('{h} hours · {n} entries', { h: last.report.total, n: last.report.entries.length })}</Text>
              <Text style={[s.body, { fontSize: 13, marginTop: 4 }]}>{t('Your counselor can check it at:')}</Text>
              <Text selectable style={{ color: C.brand, fontWeight: '700', marginTop: 2 }} accessibilityLabel={t('Report check link')}>
                {last.url}
              </Text>
            </View>
          ) : null}
        </FadeIn>
      </ScrollView>
    </View>
  );
}
