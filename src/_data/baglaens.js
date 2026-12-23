// Regneeksemplet på /businesscase/ (udkast 23/12 2026), regnet ved bygget med den samme fil, som browseren kører.
// Så står eksemplets svar i siden uden JavaScript, og de to kan ikke komme til at sige hver sit.
const r = require("../_includes/businesscase-regner.js");
module.exports = { standard: r.STANDARD, ud: r.tekster(r.regn(r.STANDARD)) };
