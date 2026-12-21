// Preenche o PDF editável da ficha com os valores calculados.
async function fillPdf(PDFLib, bytes, vals) {
  var doc = await PDFLib.PDFDocument.load(bytes);
  var font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  var form = doc.getForm();
  var map = { '\u2013': '-', '\u2014': '-', '\u2192': '->', '\u2265': '>=', '\u2264': '<=', '\u2026': '...', '\u201c': '"', '\u201d': '"', '\u2018': "'", '\u2019': "'" };
  function clean(t) {
    return String(t).replace(/[^\n\x20-\x7e\xa0-\xff]/g, function (ch) { return map[ch] || ''; });
  }
  function daSize(fl) {
    var wd = fl.acroField.getWidgets()[0];
    var da = (wd.getDefaultAppearance && wd.getDefaultAppearance()) || fl.acroField.getDefaultAppearance() || '';
    da = da.replace(/\\([0-7]{3})/g, function (_, o) { return String.fromCharCode(parseInt(o, 8)); });
    var m = da.match(/([\d.]+)\s+Tf/); return m ? parseFloat(m[1]) : 10;
  }
  function fits(text, size, w, h, multi) {
    if (!multi) return font.widthOfTextAtSize(text, size) <= w;
    var lines = 0;
    text.split('\n').forEach(function (par) {
      var line = '';
      par.split(' ').forEach(function (word) {
        var t = line ? line + ' ' + word : word;
        if (font.widthOfTextAtSize(t, size) > w && line) { lines++; line = word; } else line = t;
      });
      lines++;
    });
    return lines * size * 1.18 <= h;
  }
  Object.keys(vals).forEach(function (name) {
    var fl; try { fl = form.getTextField(name); } catch (e) { return; }
    var text = clean(vals[name]);
    if (!text) return;
    var rect = fl.acroField.getWidgets()[0].getRectangle();
    var multi = fl.isMultiline(), size = daSize(fl), w = rect.width - 4, h = rect.height - 4;
    while (size > 4.5 && !fits(text, size, w, h, multi)) size -= 0.25;
    var da = '/Helv ' + size.toFixed(2) + ' Tf 0.11 0.16 0.19 rg';
    fl.acroField.setDefaultAppearance(da);
    fl.acroField.getWidgets().forEach(function (wd) { wd.setDefaultAppearance(da); });
    fl.setText(text);
    fl.setFontSize(Math.round(size * 10) / 10);
  });
  form.updateFieldAppearances(font);
  return await doc.save();
}
if (typeof module !== 'undefined') module.exports = fillPdf;
