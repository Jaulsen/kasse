/* Moderne Oberfläche „Lichterzoom“ (umschaltbar unter Anzeige): Ebenen Kasse › Stand › Markt › Verein › Mein Bereich.
   Im Bild wischen wechselt die Ebene, die Trennleiste darunter öffnet das große Menü. Funktionen wie in der klassischen Oberfläche. */
const modern = () => S.ui === 'modern';
const LZ = ['', 'lz_stand', 'lz_markt', 'lz_verein', 'lz_ich'];
const LZ_NAME = ['Kasse', 'Stand', 'Markt', 'Verein', 'Mein Bereich'];
const LZ_SZENE = ['kasse', 'stand', 'markt', 'verein', 'ich'];
/* Unterseiten: zu welcher Ebene sie gehören (Kopf und Zurück) */
const LZ_SEITE = {
  staende: 0,
  standbons: 1,
  checkliste: 1,
  vorlagen: 1,
  standedit: 1,
  preise: 1,
  plan: 2,
  struktur: 2,
  marktedit: 2,
  kopieren: 2,
  auswertung: 2,
  rundschreiben: 3,
  rueckmeldungen: 3,
  einstellungen: 3,
  kategorien: 3,
  personen: 3,
  personenadmin: 3,
  log: 3,
  lasttest: 3,
  saison: 3,
  produkt: 3,
  bons: 4,
  schichten: 4,
  aufgaben: 4,
  anzeige: 4,
  feedback: 4,
  profil: 4
};
const LZ_BILD = {
  kasse: `<svg viewBox="0 0 390 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hK$" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#091330"></stop><stop offset="1" stop-color="#223A66"></stop></linearGradient><linearGradient id="fK$" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="#0C1628" stop-opacity="0"></stop><stop offset="1" stop-color="#0C1628"></stop></linearGradient><filter id="bK$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter></defs><rect width="390" height="250" fill="url(#hK$)"></rect><circle cx="250" cy="34" r="12" fill="#F4EBD0" opacity=".8"></circle><path d="M0 160V128h22v-14l14-12 14 12v14h30v-26l10-30 10 30v26h40v14h200v-10h24v-18h16v18h20v28z" fill="#14244A"></path><path d="M88 128L195 66 302 128z" fill="#5A3420"></path><path d="M88 128L195 66 302 128 292 133 195 77 98 133z" fill="#EEF3FA"></path><rect x="104" y="128" width="182" height="110" fill="#7A4A2A"></rect><path d="M104 152h182M104 176h182M104 222h182" stroke="#5E3820" stroke-width="2"></path><rect x="124" y="146" width="142" height="56" rx="4" fill="#FFB347" filter="url(#bK$)"></rect><rect x="128" y="150" width="134" height="48" rx="3" fill="#FFD08A"></rect><path d="M120 146h150l-8 13H128z" fill="#2F8F3A"></path><rect x="116" y="198" width="158" height="10" fill="#4A2A18"></rect><rect x="0" y="234" width="390" height="16" fill="#DDE6F2" opacity=".85"></rect><path d="M0 40Q195 150 390 40" stroke="#2B2B2B" stroke-width="1.5" fill="none"></path><g fill="#FFC46B" filter="url(#bK$)"><circle class="lz-tw" cx="19.5" cy="50.5" r="7"></circle><circle class="lz-tw2" cx="58.5" cy="68.1" r="7"></circle><circle class="lz-tw" cx="97.5" cy="81.3" r="7"></circle><circle class="lz-tw2" cx="136.5" cy="90.1" r="7"></circle><circle class="lz-tw" cx="175.5" cy="94.5" r="7"></circle><circle class="lz-tw2" cx="214.5" cy="94.5" r="7"></circle><circle class="lz-tw" cx="253.5" cy="90.1" r="7"></circle><circle class="lz-tw2" cx="292.5" cy="81.3" r="7"></circle><circle class="lz-tw" cx="331.5" cy="68.1" r="7"></circle><circle class="lz-tw2" cx="370.5" cy="50.5" r="7"></circle></g><g fill="#FFEFC4"><circle cx="19.5" cy="50.5" r="2.6"></circle><circle cx="58.5" cy="68.1" r="2.6"></circle><circle cx="97.5" cy="81.3" r="2.6"></circle><circle cx="136.5" cy="90.1" r="2.6"></circle><circle cx="175.5" cy="94.5" r="2.6"></circle><circle cx="214.5" cy="94.5" r="2.6"></circle><circle cx="253.5" cy="90.1" r="2.6"></circle><circle cx="292.5" cy="81.3" r="2.6"></circle><circle cx="331.5" cy="68.1" r="2.6"></circle><circle cx="370.5" cy="50.5" r="2.6"></circle></g><g fill="#FFFFFF" opacity=".7"><circle class="lz-sn" cx="40" cy="10" r="1.6"></circle><circle class="lz-sn" cx="120" cy="40" r="1.2" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="210" cy="0" r="1.8" style="animation-delay:-6s"></circle><circle class="lz-sn" cx="300" cy="30" r="1.3" style="animation-delay:-2s"></circle><circle class="lz-sn" cx="360" cy="5" r="1.6" style="animation-delay:-5s"></circle><circle class="lz-sn" cx="80" cy="20" r="1" style="animation-delay:-7s"></circle></g><rect width="390" height="250" fill="url(#fK$)"></rect></svg>`,
  stand: `<svg viewBox="0 0 390 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="bS$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter><linearGradient id="fS$" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0C1628" stop-opacity="0"></stop><stop offset="1" stop-color="#0C1628"></stop></linearGradient></defs><rect width="390" height="220" fill="#13264D"></rect><path d="M0 0h390v120H0z" fill="#0A1432"></path><path d="M14 150L70 118 126 150z" fill="#4E2E1C"></path><rect x="24" y="150" width="92" height="60" fill="#6E4226"></rect><path d="M134 146L195 104 256 146z" fill="#5A3420"></path><rect x="144" y="146" width="102" height="64" fill="#7A4A2A"></rect><path d="M264 150L320 118 376 150z" fill="#4E2E1C"></path><rect x="274" y="150" width="92" height="60" fill="#6E4226"></rect><g stroke="#EEF3FA" stroke-width="4" fill="none" stroke-linejoin="round"><path d="M14 150L70 118 126 150"></path><path d="M134 146L195 104 256 146"></path><path d="M264 150L320 118 376 150"></path></g><g fill="#FFB347" filter="url(#bS$)"><rect x="154" y="156" width="82" height="32"></rect></g><g fill="#FFD08A"><rect x="38" y="164" width="64" height="22" opacity=".7"></rect><rect x="158" y="160" width="74" height="24"></rect><rect x="288" y="164" width="64" height="22" opacity=".7"></rect></g><path d="M0 50Q195 110 390 50" stroke="#2B2B2B" stroke-width="1.5" fill="none"></path><g fill="#FFC46B" filter="url(#bS$)"><circle class="lz-tw2" cx="19.5" cy="55.7" r="6"></circle><circle class="lz-tw" cx="58.5" cy="65.3" r="6"></circle><circle class="lz-tw2" cx="97.5" cy="72.5" r="6"></circle><circle class="lz-tw" cx="136.5" cy="77.3" r="6"></circle><circle class="lz-tw2" cx="175.5" cy="79.7" r="6"></circle><circle class="lz-tw" cx="214.5" cy="79.7" r="6"></circle><circle class="lz-tw2" cx="253.5" cy="77.3" r="6"></circle><circle class="lz-tw" cx="292.5" cy="72.5" r="6"></circle><circle class="lz-tw2" cx="331.5" cy="65.3" r="6"></circle><circle class="lz-tw" cx="370.5" cy="55.7" r="6"></circle></g><g fill="#FFFFFF" opacity=".65"><circle class="lz-sn" cx="40" cy="10" r="1.5"></circle><circle class="lz-sn" cx="140" cy="40" r="1.2" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="240" cy="0" r="1.7" style="animation-delay:-6s"></circle><circle class="lz-sn" cx="330" cy="30" r="1.3" style="animation-delay:-2s"></circle></g><rect width="390" height="220" fill="url(#fS$)"></rect></svg>`,
  markt: `<svg viewBox="0 0 390 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="bM$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter><linearGradient id="fM$" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0C1628" stop-opacity="0"></stop><stop offset="1" stop-color="#0C1628"></stop></linearGradient></defs><rect width="390" height="220" fill="#0A1432"></rect><path d="M40 40L350 34 372 210 18 214z" fill="#1A2E55"></path><path d="M195 36V214M30 124H362" stroke="#C9D6EA" stroke-opacity=".18" stroke-width="8"></path><g><rect x="60" y="60" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M60 72h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="64" y="84" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw2"></rect></g><g><rect x="130" y="56" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M130 68h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="134" y="80" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw"></rect></g><g><rect x="232" y="56" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M232 68h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="236" y="80" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw2"></rect></g><g><rect x="300" y="60" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M300 72h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="304" y="84" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw"></rect></g><g><rect x="56" y="150" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M56 162h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="60" y="174" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw2"></rect></g><g><rect x="128" y="154" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M128 166h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="132" y="178" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw"></rect></g><g><rect x="236" y="154" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M236 166h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="240" y="178" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw2"></rect></g><g><rect x="304" y="150" width="40" height="24" rx="2" fill="#E6EDF7"></rect><path d="M304 162h40" stroke="#B9C6D9" stroke-width="2"></path><rect x="308" y="174" width="32" height="5" fill="#FFB347" filter="url(#bM$)" class="lz-tw"></rect></g><path d="M40 40L350 34 372 210 18 214z" stroke="#FFC46B" stroke-opacity=".5" stroke-width="2" stroke-dasharray="2 8" fill="none"></path><g fill="#FFFFFF" opacity=".65"><circle class="lz-sn" cx="40" cy="10" r="1.5"></circle><circle class="lz-sn" cx="140" cy="40" r="1.2" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="240" cy="0" r="1.7" style="animation-delay:-6s"></circle><circle class="lz-sn" cx="330" cy="30" r="1.3" style="animation-delay:-2s"></circle></g><rect width="390" height="220" fill="url(#fM$)"></rect></svg>`,
  verein: `<svg viewBox="0 0 390 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="bA$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter><linearGradient id="fA$" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0C1628" stop-opacity="0"></stop><stop offset="1" stop-color="#0C1628"></stop></linearGradient></defs><rect width="390" height="220" fill="#0A1432"></rect><path d="M0 110Q90 70 190 100T390 90V220H0z" fill="#13264D"></path><path d="M0 160Q120 120 230 150T390 140V220H0z" fill="#183059"></path><path d="M-10 140Q90 110 170 150T400 150" stroke="#2B4A80" stroke-width="5" fill="none"></path><g fill="#0E1D3C"><path d="M300 110l7-14 7 14zM314 116l6-12 6 12zM60 150l7-14 7 14z"></path></g><g fill="#FFC46B" filter="url(#bA$)"><circle class="lz-tw" cx="95" cy="100" r="11"></circle><circle class="lz-tw2" cx="250" cy="120" r="9"></circle><circle class="lz-tw" cx="170" cy="168" r="9"></circle><circle class="lz-tw2" cx="330" cy="160" r="7"></circle></g><g fill="#FFEFC4"><circle cx="95" cy="100" r="3"></circle><circle cx="250" cy="120" r="3"></circle><circle cx="170" cy="168" r="3"></circle><circle cx="330" cy="160" r="2.5"></circle></g><g fill="#FFFFFF" opacity=".65"><circle class="lz-sn" cx="40" cy="10" r="1.5"></circle><circle class="lz-sn" cx="140" cy="40" r="1.2" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="240" cy="0" r="1.7" style="animation-delay:-6s"></circle><circle class="lz-sn" cx="330" cy="30" r="1.3" style="animation-delay:-2s"></circle></g><rect width="390" height="220" fill="url(#fA$)"></rect></svg>`,
  ich: `<svg viewBox="0 0 390 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="bI$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter><linearGradient id="fI$" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0C1628" stop-opacity="0"></stop><stop offset="1" stop-color="#0C1628"></stop></linearGradient></defs><rect width="390" height="220" fill="#10203F"></rect><g filter="url(#bI$)" opacity=".8"><circle class="lz-tw" cx="50" cy="60" r="16" fill="#FFC46B"></circle><circle class="lz-tw2" cx="130" cy="30" r="10" fill="#5B9BE6"></circle><circle class="lz-tw2" cx="200" cy="80" r="12" fill="#5FD16E"></circle><circle class="lz-tw" cx="360" cy="50" r="14" fill="#F28C4B"></circle></g><path d="M300 0v40" stroke="#3A3A3A" stroke-width="2"></path><circle class="lz-tw" cx="300" cy="80" r="34" fill="#FFB347" filter="url(#bI$)" opacity=".7"></circle><path d="M282 40h36l-4 8h-28z" fill="#2A1C10"></path><rect x="284" y="48" width="32" height="54" rx="6" fill="#FFD08A" stroke="#2A1C10" stroke-width="4"></rect><path d="M300 48v54M284 75h32" stroke="#2A1C10" stroke-width="2"></path><path d="M280 102h40l-4 8h-32z" fill="#2A1C10"></path><rect y="170" width="390" height="50" fill="#5A3420"></rect><g fill="#FFFFFF" opacity=".65"><circle class="lz-sn" cx="40" cy="10" r="1.5"></circle><circle class="lz-sn" cx="140" cy="40" r="1.2" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="240" cy="0" r="1.7" style="animation-delay:-6s"></circle><circle class="lz-sn" cx="330" cy="30" r="1.3" style="animation-delay:-2s"></circle></g><rect width="390" height="220" fill="url(#fI$)"></rect></svg>`,
  platz: `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hP$" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060D22"></stop><stop offset=".3" stop-color="#14274D"></stop><stop offset="1" stop-color="#0A142C"></stop></linearGradient><filter id="bP$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter></defs><rect width="390" height="844" fill="url(#hP$)"></rect><path d="M70 176L320 176 388 700 2 700z" fill="#162B52"></path><path d="M195 176V700M40 420H350M110 300Q195 330 280 300M60 560Q195 600 330 560" stroke="#C9D6EA" stroke-opacity=".14" stroke-width="10" fill="none"></path><path d="M70 176L2 700M320 176L388 700" stroke="#2B2B2B" stroke-width="1.5"></path><g fill="#FFC46B" filter="url(#bP$)"><circle class="lz-tw" cx="61" cy="245" r="6"></circle><circle class="lz-tw2" cx="50" cy="330" r="6"></circle><circle class="lz-tw" cx="39" cy="415" r="6"></circle><circle class="lz-tw2" cx="28" cy="500" r="6"></circle><circle class="lz-tw" cx="17" cy="585" r="6"></circle><circle class="lz-tw2" cx="7" cy="665" r="6"></circle><circle class="lz-tw2" cx="329" cy="245" r="6"></circle><circle class="lz-tw" cx="340" cy="330" r="6"></circle><circle class="lz-tw2" cx="351" cy="415" r="6"></circle><circle class="lz-tw" cx="362" cy="500" r="6"></circle><circle class="lz-tw2" cx="373" cy="585" r="6"></circle><circle class="lz-tw" cx="383" cy="665" r="6"></circle></g><g fill="#FFFFFF" opacity=".55"><circle class="lz-sn" cx="40" cy="20" r="1.5"></circle><circle class="lz-sn" cx="150" cy="120" r="1.2" style="animation-delay:-5s"></circle><circle class="lz-sn" cx="260" cy="40" r="1.7" style="animation-delay:-9s"></circle><circle class="lz-sn" cx="350" cy="200" r="1.3" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="95" cy="80" r="1.1" style="animation-delay:-12s"></circle></g></svg>`,
  karte: `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="hC$" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#060D22"></stop><stop offset=".3" stop-color="#14274D"></stop><stop offset="1" stop-color="#0A142C"></stop></linearGradient><filter id="bC$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter></defs><rect width="390" height="844" fill="url(#hC$)"></rect><path d="M0 300Q80 250 160 290T330 270T390 280V844H0z" fill="#12244A"></path><path d="M0 430Q100 380 200 420T390 400V844H0z" fill="#162C56"></path><path d="M0 600Q120 550 230 590T390 570V844H0z" fill="#132750"></path><path d="M-10 520Q90 480 170 530T300 500T400 540" stroke="#2B4A80" stroke-width="6" fill="none"></path><g fill="#0E1D3C"><path d="M300 330l8-16 8 16zM316 336l7-14 7 14zM60 470l8-16 8 16zM76 476l7-14 7 14zM330 640l8-16 8 16zM120 690l8-16 8 16z"></path></g><g fill="#FFC46B" filter="url(#bC$)"><circle class="lz-tw" cx="60" cy="258" r="12"></circle><circle class="lz-tw2" cx="300" cy="318" r="10"></circle><circle class="lz-tw" cx="70" cy="428" r="10"></circle></g><circle cx="250" cy="490" r="8" fill="#7F8BA3" opacity=".5"></circle><g fill="#FFFFFF" opacity=".55"><circle class="lz-sn" cx="40" cy="20" r="1.5"></circle><circle class="lz-sn" cx="150" cy="120" r="1.2" style="animation-delay:-5s"></circle><circle class="lz-sn" cx="260" cy="40" r="1.7" style="animation-delay:-9s"></circle><circle class="lz-sn" cx="350" cy="200" r="1.3" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="95" cy="80" r="1.1" style="animation-delay:-12s"></circle></g></svg>`,
  ichgross: `<svg viewBox="0 0 390 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><filter id="bI2$" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="4"></feGaussianBlur></filter><linearGradient id="fI2$" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#0C1628" stop-opacity="0"></stop><stop offset="1" stop-color="#0C1628"></stop></linearGradient></defs><rect width="390" height="220" fill="#10203F"></rect><g filter="url(#bI2$)" opacity=".8"><circle class="lz-tw" cx="50" cy="60" r="16" fill="#FFC46B"></circle><circle class="lz-tw2" cx="130" cy="30" r="10" fill="#5B9BE6"></circle><circle class="lz-tw2" cx="200" cy="80" r="12" fill="#5FD16E"></circle><circle class="lz-tw" cx="360" cy="50" r="14" fill="#F28C4B"></circle></g><path d="M300 0v40" stroke="#3A3A3A" stroke-width="2"></path><circle class="lz-tw" cx="300" cy="80" r="34" fill="#FFB347" filter="url(#bI2$)" opacity=".7"></circle><path d="M282 40h36l-4 8h-28z" fill="#2A1C10"></path><rect x="284" y="48" width="32" height="54" rx="6" fill="#FFD08A" stroke="#2A1C10" stroke-width="4"></rect><path d="M300 48v54M284 75h32" stroke="#2A1C10" stroke-width="2"></path><path d="M280 102h40l-4 8h-32z" fill="#2A1C10"></path><rect y="170" width="390" height="50" fill="#5A3420"></rect><g fill="#FFFFFF" opacity=".65"><circle class="lz-sn" cx="40" cy="10" r="1.5"></circle><circle class="lz-sn" cx="140" cy="40" r="1.2" style="animation-delay:-3s"></circle><circle class="lz-sn" cx="240" cy="0" r="1.7" style="animation-delay:-6s"></circle><circle class="lz-sn" cx="330" cy="30" r="1.3" style="animation-delay:-2s"></circle></g><rect width="390" height="220" fill="url(#fI2$)"></rect></svg>`
};
const lzBild = (n, suf) => LZ_BILD[n].split('$').join(suf);
const lzMaerkte = () => MAERKTE().filter(m => !m.archiviert && STAENDE().some(s => s.markt_id === m.markt_id));
function lzMarkt() {
  const l = lzMaerkte();
  if (!l.some(m => m.markt_id === ui.mz)) ui.mz = ((stand() && marktVon(stand())) || l[0] || {}).markt_id;
  return ui.mz;
}
const lzStaende = mid => STAENDE().filter(s => s.markt_id === mid);
function lzMarktSetzen(mid) {
  ui.mz = mid;
  ui.pm = mid;
  ui.aw = { markt: mid, tag: 'gesamt' };
}
function lzStandSetzen(sid) {
  if (S.stand_id !== sid) {
    S.cart = {};
    ui.kat = 'Alle';
    ui.q = '';
    ui.rueckgeld = null;
  }
  S.stand_id = sid;
  const st = stand(sid);
  if (st) lzMarktSetzen(st.markt_id);
}

/* Kacheln je Ebene, aus derselben Gliederung wie das klassische Menü */
function lzKacheln(i) {
  const g = gruppen();
  const org = (g.find(x => x.titel === 'Organisation') || { teile: [] }).teile;
  const teil = t => ((org.find(x => x.titel === t || x.titel.indexOf(t + ' ·') === 0) || {}).items || []).filter(x => x[0].indexOf('~stand:') !== 0);
  const extra = k =>
    g
      .filter(x => !x.titel)
      .flatMap(x => x.items)
      .filter(x => x[0] === k);
  if (i === 1) return teil('Stand').concat([['schichten', I.cal, 'Meine Schichten']]);
  if (i === 2) return teil('Markt');
  if (i === 3) return teil('Verein').concat(extra('personen'), extra('~produkte'));
  if (i === 4) {
    const n = meineAufgaben().length;
    return [
      ['bons', I.receipt, 'Meine Bons'],
      ['schichten', I.cal, 'Meine Schichten'],
      n && ['aufgaben', I.list, 'Meine Aufgaben', n],
      meineProdukte().length && ['~meine', I.tag, 'Meine Produkte'],
      ['anzeige', I.eye, 'Anzeige'],
      ['feedback', I.chat, 'Rückmeldung'],
      ['~logout', I.out, 'Abmelden']
    ].filter(Boolean);
  }
  return [];
}
const lzEbenen = () => [0, 1, 2, 3, 4].filter(i => i === 0 || i === 1 || i === 4 || lzKacheln(i).length);
/* Seiten, die an mehreren Ebenen hängen (z. B. Meine Schichten): die Ebene, aus der man kam, gilt */
function lzSeiteEbene(name) {
  const q = ui.lzQ;
  if (q && q.seite === name && q.e != null) return q.e;
  return LZ_SEITE[name] != null ? LZ_SEITE[name] : ui.lzE || 0;
}
function lzEbene() {
  if (!ui.page) return ui.service === 'alle' ? 3 : ui.service === 'meine' ? 4 : 0;
  const i = LZ.indexOf(ui.page);
  return i > 0 ? i : lzSeiteEbene(ui.page);
}
const lzUnterseite = () => !!(ui.page ? LZ.indexOf(ui.page) < 1 : ui.service);
/* Zurück aus einer Unterseite ohne eigene Elternseite: zur Ebene */
const lzZurueck = name => {
  const i = lzSeiteEbene(name);
  return i ? LZ[i] : 'kasse';
};
/* Produkte (Ansicht über der Kasse) schließen: zurück in die Ebene, aus der sie geöffnet wurden */
function lzServiceZu() {
  const i = ui.service === 'meine' ? 4 : ui.service === 'alle' ? 3 : 0;
  ui.service = null;
  ui.lzDir = 'l';
  ui.lzAlt = i;
  verlassen(() => (i ? go(LZ[i]) : home()));
}
function lzZu(i) {
  const alt = lzEbene();
  if (i === alt && !lzUnterseite()) return;
  ui.lzDir = i < alt ? 'l' : 'r';
  ui.lzAlt = alt;
  verlassen(() => (i ? go(LZ[i]) : home()));
}
function lzSchritt(d) {
  const l = lzEbenen(),
    k = l.indexOf(lzEbene());
  if (l[k + d] != null) lzZu(l[k + d]);
}

/* Bis zu drei Stände bzw. Märkte direkt im Bild, der Rest im großen Menü */
function lzDrei(liste, sel) {
  const l = liste.slice(0, 3);
  if (sel && !l.some(x => x.id === sel)) l[2] = liste.find(x => x.id === sel) || l[2];
  return l;
}
function lzAuswahl(i) {
  if (i === 1) {
    const l = lzStaende(lzMarkt()).map(s => ({ id: s.stand_id, n: s.name }));
    return { art: 'st', l, sel: S.stand_id };
  }
  if (i === 2)
    return {
      art: 'mk',
      l: lzMaerkte().map(m => ({ id: m.markt_id, n: m.name })),
      sel: lzMarkt()
    };
  return null;
}
function lzTitel(i) {
  const st = stand(),
    m = MAERKTE().find(x => x.markt_id === lzMarkt());
  if (i === 0) return st ? [st.name, (marktVon(st) || {}).name || ''] : ['Stand wählen', ''];
  if (i === 1) return st && st.markt_id === lzMarkt() ? [st.name, m ? m.name : ''] : ['Stand', m ? m.name : ''];
  if (i === 2) return [m ? m.name : 'Markt', 'Markt'];
  if (i === 3) return ['Verein', gruppeName(S.user.gruppe_id)];
  return [S.user.name, rolleText()];
}
function lzOben(i) {
  const n = hinweisZahl();
  return `<div class="lzoben">
    <button class="lzlogo" data-home aria-label="Zur Kasse"><img src="icon-192.png" alt=""></button>
    ${chipHtml()}
    <button class="lzglocke${n ? ' neu' : ''}" data-go="hinweise" aria-label="${n ? n + ' neue Nachrichten' : 'Nachrichten'}">${I.bell}${n ? `<b>${n}</b>` : ''}</button>
    <span class="lzfrei"></span>
    <span class="lzpunkte">${lzEbenen()
      .map(k => `<button data-lze="${k}" aria-label="${LZ_NAME[k]}"${k === i ? ' aria-current="true"' : ''}><span></span></button>`)
      .join('')}</span>
  </div>`;
}
/* Weicher Wechsel: die alte Szene zieht wie eine Kamerafahrt weg, die neue kommt herein */
function lzSzenen(neu, alt, dir, suf) {
  const weich = alt && alt !== neu && !S.ruhig;
  return (
    (weich ? `<div class="lzszene alt weg${dir}">${lzBild(alt, suf + 'a')}</div>` : '') +
    `<div class="lzszene${weich ? ' neu' + dir : ''}">${lzBild(neu, suf)}</div>`
  );
}
function lzKopf() {
  const i = lzEbene();
  if (ui.lzQ && ui.lzQ.seite !== ui.page) ui.lzQ = null;
  if (render.page !== ui.page) ui.lzKlein = false;
  app.classList.toggle('lzklein', !!ui.lzKlein && !lzUnterseite());
  ui.lzE = i;
  const ein = ui.lzDir ? ' von' + ui.lzDir : '';
  const szene = lzSzenen(LZ_SZENE[i], ui.lzAlt != null ? LZ_SZENE[ui.lzAlt] : null, ui.lzDir || 'r', 'k');
  ui.lzDir = ui.lzAlt = null;
  if (lzUnterseite()) return `<header class="lzkopf schmal e${i}" data-lzkopf>${szene}${lzOben(i)}</header>`;
  const [t, u] = lzTitel(i),
    a = lzAuswahl(i);
  const chips = a
    ? lzDrei(a.l, a.sel)
        .map(x => `<button class="lzchip" data-lz${a.art}="${esc(x.id)}" aria-pressed="${x.id === a.sel}">${esc(x.n)}</button>`)
        .join('') + (a.l.length > 3 ? `<button class="lzchip mehr" data-lzmehr>+${a.l.length - 3}</button>` : '')
    : '';
  return `<header class="lzkopf e${i}" data-lzkopf>
    ${szene}
    ${lzOben(i)}
    <div class="lztitel${a ? ' hoch' : ''}${ein}"><b>${esc(t)}</b><small>${esc(u)}</small></div>
    ${chips ? `<div class="lzchips">${chips}</div>` : ''}
  </header>
  <button class="lzleiste" data-lzauf aria-label="Menü"><span></span></button>`;
}

/* Ebenen-Seiten: nur Kacheln, Titel und Bild stehen im Kopf */
function lzKachelHtml(i) {
  const k = lzKacheln(i);
  const ohne = i === 1 && !(stand() && stand().markt_id === lzMarkt());
  return `<div class="lzkacheln">${k
    .filter(x => !ohne || x[0] === 'schichten')
    .map(
      x =>
        `<button class="lzkachel" data-lzk="${esc(x[0])}"><span class="ic">${x[1]}</span><span class="t">${esc(x[2])}</span>${x[3] ? `<span class="dbadge">${x[3]}</span>` : ''}</button>`
    )
    .join('')}</div>`;
}
function lzKachelKlick(k, e) {
  if (k === '~produkte') return produkteOeffnen('alle');
  if (k === '~meine') return produkteOeffnen('meine');
  if (k === '~logout') {
    if (VORSCHAU) return uebungBeenden(false);
    if (S.queue.length && !confirmLogout()) return;
    return logout();
  }
  ui.lzQ = { seite: k, e: e != null ? e : lzEbene() };
  go(k);
}
const lzKachelBind = root => root.querySelectorAll('[data-lzk]').forEach(b => b.addEventListener('click', () => lzKachelKlick(b.dataset.lzk)));
const lzFuss = () => `<div class="lzfuss">${DEMO ? demoHtml() : ''}<p class="hint">Version ${APP_VERSION}</p></div>`;
[1, 2, 3, 4].forEach(i => {
  P[LZ[i]] = {
    titel: LZ_NAME[i],
    klasse: 'lzseite',
    body: () => lzKachelHtml(i) + (i === 4 ? lzFuss() : ''),
    bind: root => {
      lzKachelBind(root);
      if (i === 4 && DEMO) bindDemo(root);
    }
  };
});

/* Großes Menü: Stände bzw. Märkte als Karte, Ebene wechseln bleibt im Menü, Schließen übernimmt die Auswahl */
function lzGrossHtml() {
  if (!ui.lzGross) return '';
  const g = ui.lzGross,
    i = g.e;
  const mid = g.mk || lzMarkt();
  let karten;
  if (i <= 1)
    karten = lzStaende(mid).map(s => {
      const an = (g.st || S.stand_id) === s.stand_id;
      const info = eingeteilt(s.stand_id) ? 'heute eingeteilt' : leitet(s.stand_id) ? 'Leitung' : naechsteZeit(s);
      return `<button class="lzkarte${an ? ' an' : ''}${eingeteilt(s.stand_id) || leitet(s.stand_id) || darfStand(s.stand_id) ? '' : ' matt'}" data-lzgst="${esc(s.stand_id)}">${I.pin}<b>${esc(s.name)}</b><small>${esc(info)}</small></button>`;
    });
  else if (i === 2)
    karten = lzMaerkte().map(
      m =>
        `<button class="lzkarte${m.markt_id === mid ? ' an' : ''}" data-lzgmk="${esc(m.markt_id)}">${I.cal}<b>${esc(m.name)}</b><small>${esc([fmtDate(m.datum_von), m.datum_bis !== m.datum_von && fmtDate(m.datum_bis)].filter(Boolean).join(' – '))}</small></button>`
    );
  else karten = lzKacheln(i).map(x => `<button class="lzkarte" data-lzgk="${esc(x[0])}">${x[1]}<b>${esc(x[2])}</b></button>`);
  const m = MAERKTE().find(x => x.markt_id === mid);
  const unter = i <= 1 ? (m ? m.name : '') : i === 2 ? gruppeName(S.user.gruppe_id) : i === 4 ? S.user.name : '';
  const l = lzEbenen(),
    k = l.indexOf(i);
  const bild = e => (e <= 1 ? 'platz' : e === 4 ? 'ichgross' : 'karte');
  const dir = g.dir ? ' von' + g.dir : '';
  const szene = lzSzenen(bild(i), g.alt != null ? bild(g.alt) : null, g.dir || 'r', 'g');
  const auf = g.auf;
  g.dir = g.alt = null;
  g.auf = false;
  return `<div class="lzgross e${i}${auf ? ' auf' : ''}" data-lzgross>
    ${szene}
    <div class="lzgkopf"><button data-lzgs="-1" aria-label="Ebene zurück"${k > 0 ? '' : ' disabled'}>${I.back}</button><div class="lzgtitel${dir}"><b>${LZ_NAME[i]}</b><small>${esc(unter)}</small></div><button class="vor" data-lzgs="1" aria-label="Ebene vor"${k < l.length - 1 ? '' : ' disabled'}>${I.back}</button></div>
    <nav class="lzgebenen" aria-label="Ebenen">${l.map(x => `<button data-lzge="${x}" aria-pressed="${x === i}">${LZ_NAME[x]}</button>`).join('')}</nav>
    <div class="lzkarten${dir}">${karten.join('') || listeLeer('Nichts zu wählen')}</div>
    <button class="lzleiste unten" data-lzzu aria-label="Menü schließen"><span></span></button>
  </div>`;
}
function lzGrossZu() {
  const el = app.querySelector('[data-lzgross]');
  if (!el || el.classList.contains('zu')) return;
  if (S.ruhig) return lzGrossFertig();
  el.classList.add('zu');
  setTimeout(lzGrossFertig, 260);
}
function lzGrossFertig() {
  const g = ui.lzGross;
  if (!g) return;
  ui.lzGross = null;
  if (g.mk) lzMarktSetzen(g.mk);
  if (g.st) lzStandSetzen(g.st);
  const i = g.e;
  if (i === lzEbene() && !lzUnterseite()) return render();
  ui.lzDir = 'r';
  verlassen(() => (i ? go(LZ[i]) : home()));
}

/* Wischen: Finger (Touch) oder Maus; fn(dx, dy, start) am Ende der Bewegung */
function lzGeste(el, fn, beimStart) {
  let s0 = null;
  const an = (x, y, t) => {
    s0 = Object.assign({ x, y }, beimStart ? beimStart(t) : {});
  };
  const ende = (x, y) => {
    if (!s0) return;
    const st = s0;
    s0 = null;
    fn(x - st.x, y - st.y, st);
  };
  el.addEventListener(
    'touchstart',
    e => {
      if (e.touches.length === 1) an(e.touches[0].clientX, e.touches[0].clientY, e.target);
      else s0 = null;
    },
    { passive: true }
  );
  el.addEventListener('touchend', e => ende(e.changedTouches[0].clientX, e.changedTouches[0].clientY), { passive: true });
  el.addEventListener('touchcancel', () => (s0 = null), { passive: true });
  el.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    an(e.clientX, e.clientY, e.target);
    window.addEventListener('pointerup', x => ende(x.clientX, x.clientY), {
      once: true,
      capture: true
    });
  });
}
const lzQuer = (dx, dy) => Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4;
const lzRunter = (dx, dy) => dy > 60 && dy > Math.abs(dx) * 1.4;
/* Liegt der Start in etwas, das selbst waagrecht scrollt (z. B. Personalplan)? */
function lzScrolltQuer(t, bis) {
  for (let el = t; el && el !== bis; el = el.parentElement)
    if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
  return false;
}
/* Trennleiste: antippen oder ziehen (nach unten öffnen, nach oben schließen) */
function lzLeiste(el, auf, fn) {
  let y0 = null;
  el.addEventListener('pointerdown', e => {
    y0 = e.clientY;
    e.stopPropagation();
    try {
      el.setPointerCapture(e.pointerId);
    } catch (err) {}
  });
  el.addEventListener('pointerup', e => {
    e.stopPropagation();
    if (y0 == null) return;
    const dy = e.clientY - y0;
    y0 = null;
    if (auf ? dy > -10 : dy < 10) fn();
  });
}
function lzBind(root) {
  const unter = lzUnterseite();
  const auf = () => {
    ui.lzGross = { e: lzEbene(), auf: true };
    render();
  };
  const zurueck = () => {
    const b = root.querySelector('.page [data-back]');
    if (b) b.click();
    else if (ui.service) lzServiceZu();
  };
  const kopf = root.querySelector('[data-lzkopf]');
  if (kopf)
    lzGeste(kopf, (dx, dy) => {
      if (lzQuer(dx, dy)) return unter ? dx > 0 && zurueck() : lzSchritt(dx < 0 ? 1 : -1);
      if (!unter && lzRunter(dx, dy)) auf();
    });
  /* Arbeitsfläche: beim Scrollen geht das Bild nach oben weg; ganz oben nochmal herunterziehen öffnet das Menü */
  const sc = root.querySelector('#gw') || root.querySelector('#pb');
  if (sc && !unter) {
    sc.addEventListener(
      'scroll',
      () => {
        const k = sc.scrollTop > 24 ? true : sc.scrollTop <= 2 ? false : !!ui.lzKlein;
        if (k === !!ui.lzKlein) return;
        ui.lzKlein = k;
        app.classList.toggle('lzklein', k);
      },
      { passive: true }
    );
    lzGeste(
      sc,
      (dx, dy, st) => st.oben && lzRunter(dx, dy) && auf(),
      () => ({ oben: sc.scrollTop <= 0 && !ui.lzKlein })
    );
  }
  /* Unterseiten: nach rechts wischen = zurück */
  const pg = unter && (root.querySelector('.page') || root.querySelector('#gw'));
  if (pg)
    lzGeste(
      pg,
      (dx, dy, st) => !st.quer && lzQuer(dx, dy) && dx > 0 && zurueck(),
      t => ({ quer: lzScrolltQuer(t, pg) })
    );
  setTimeout(() => root.querySelectorAll('.lzszene.alt').forEach(x => x.remove()), 800);
  root.querySelectorAll('[data-home]').forEach(b => b.addEventListener('click', () => verlassen(home)));
  root.querySelectorAll('.lzoben [data-go]').forEach(b => b.addEventListener('click', () => verlassen(() => go(b.dataset.go))));
  root.querySelectorAll('[data-lze]').forEach(b => b.addEventListener('click', () => lzZu(+b.dataset.lze)));
  root.querySelectorAll('[data-lzst]').forEach(b =>
    b.addEventListener('click', () => {
      lzStandSetzen(b.dataset.lzst);
      render();
      loadImages();
    })
  );
  root.querySelectorAll('[data-lzmk]').forEach(b =>
    b.addEventListener('click', () => {
      lzMarktSetzen(b.dataset.lzmk);
      render();
    })
  );
  const leiste = root.querySelector('[data-lzauf]');
  if (leiste) lzLeiste(leiste, true, auf);
  const mehr = root.querySelector('[data-lzmehr]');
  if (mehr) mehr.addEventListener('click', auf);
  const gr = root.querySelector('[data-lzgross]');
  if (!gr) return;
  const ebene = d => {
    const l = lzEbenen(),
      k = l.indexOf(ui.lzGross.e);
    if (l[k + d] == null) return;
    ui.lzGross.alt = ui.lzGross.e;
    ui.lzGross.e = l[k + d];
    ui.lzGross.dir = d > 0 ? 'r' : 'l';
    render();
  };
  const liste = gr.querySelector('.lzkarten');
  lzGeste(
    gr,
    (dx, dy, st) => {
      if (lzQuer(dx, dy)) return ebene(dx < 0 ? 1 : -1);
      if (st.unten && dy < -60 && -dy > Math.abs(dx) * 1.4) lzGrossZu();
    },
    t => ({
      unten: !liste.contains(t) || liste.scrollTop + liste.clientHeight >= liste.scrollHeight - 2
    })
  );
  gr.querySelectorAll('[data-lzgs]').forEach(b => b.addEventListener('click', () => ebene(+b.dataset.lzgs)));
  gr.querySelectorAll('[data-lzge]').forEach(b =>
    b.addEventListener('click', () => {
      const n = +b.dataset.lzge;
      if (n === ui.lzGross.e) return;
      ui.lzGross.dir = n > ui.lzGross.e ? 'r' : 'l';
      ui.lzGross.alt = ui.lzGross.e;
      ui.lzGross.e = n;
      render();
    })
  );
  gr.querySelectorAll('[data-lzgst]').forEach(b =>
    b.addEventListener('click', () => {
      ui.lzGross.st = b.dataset.lzgst;
      render();
    })
  );
  gr.querySelectorAll('[data-lzgmk]').forEach(b =>
    b.addEventListener('click', () => {
      ui.lzGross.mk = b.dataset.lzgmk;
      ui.lzGross.st = null;
      render();
    })
  );
  gr.querySelectorAll('[data-lzgk]').forEach(b =>
    b.addEventListener('click', () => {
      const e = ui.lzGross.e;
      ui.lzGross = null;
      lzKachelKlick(b.dataset.lzgk, e);
    })
  );
  lzLeiste(gr.querySelector('[data-lzzu]'), false, lzGrossZu);
}
