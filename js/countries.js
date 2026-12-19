// Länderdaten (ungefähre Werte, Stand ca. 2025)
// id;Name;Einwohner (Mio);BIP (Mrd $);Staatsform D/A/X;Soldaten (Tsd);Militär % BIP;Flags;Titel;Schulden % BIP
// Staatsform: D = Demokratie, A = Autoritär, X = Diktatur
// Flags: N = Atommacht, T = NATO, E = EU, M = Monarchie
// Titel: K = Bundeskanzler, P = Präsident, M = Premierminister, sonst Klartext
const COUNTRY_TABLE = `
276;Deutschland;84;4600;D;180;2.1;TE;K;63
250;Frankreich;68;3100;D;200;2.1;NTE;P;112
826;Vereinigtes Königreich;68;3600;D;140;2.3;NT;M;100
380;Italien;59;2300;D;165;1.5;TE;M;137
724;Spanien;48;1700;D;120;1.3;TE;M;105
620;Portugal;10.4;300;D;24;1.6;TE;M;98
528;Niederlande;18;1150;D;34;2.0;TE;M;45
056;Belgien;11.8;650;D;23;1.3;TE;M;105
442;Luxemburg;0.67;90;D;1;1.0;TE;M;26
756;Schweiz;9;940;D;20;0.7;;Bundespräsident;38
040;Österreich;9.1;520;D;16;0.8;E;K;80
372;Irland;5.3;550;D;8;0.25;E;M;42
208;Dänemark;5.9;410;D;15;2.4;TE;M;30
752;Schweden;10.5;600;D;25;2.2;TE;M;33
578;Norwegen;5.5;490;D;25;2.2;T;M;40
246;Finnland;5.6;300;D;24;2.4;TE;P;80
352;Island;0.39;31;D;0;0.1;T;M;60
616;Polen;37;900;D;190;4.1;TE;P;55
203;Tschechien;10.9;340;D;27;2.1;TE;M;44
703;Slowakei;5.4;140;D;18;2.0;TE;M;58
348;Ungarn;9.6;220;D;22;2.1;TE;M;74
705;Slowenien;2.1;70;D;7;1.3;TE;M;68
191;Kroatien;3.9;90;D;15;1.8;TE;M;60
070;Bosnien und Herzegowina;3.2;28;D;10;0.8;;P;30
688;Serbien;6.6;80;A;28;2.2;;P;50
499;Montenegro;0.62;8;D;2;1.7;T;M;60
008;Albanien;2.8;25;D;8;2.0;T;M;58
807;Nordmazedonien;1.8;16;D;8;2.2;T;M;55
XKX;Kosovo;1.6;11;D;5;1.0;;M;17
300;Griechenland;10.4;250;D;140;3.0;TE;M;160
100;Bulgarien;6.4;110;D;37;2.1;TE;M;24
642;Rumänien;19;380;D;70;2.2;TE;P;52
498;Moldau;2.5;18;D;6;0.6;;P;38
804;Ukraine;37;190;D;900;20;;P;90
112;Belarus;9.2;75;X;48;1.5;;P;40
643;Russland;144;2100;X;1300;6.5;N;P;20
233;Estland;1.37;42;D;7;3.4;TE;M;22
428;Lettland;1.87;43;D;8;3.2;TE;M;45
440;Litauen;2.9;80;D;23;2.9;TE;P;38
196;Zypern;0.93;34;D;12;1.5;E;P;70
470;Malta;0.54;23;D;2;0.5;E;M;48
020;Andorra;0.08;4;D;0;0;;M;38
492;Monaco;0.04;9;D;0;0;M;Fürst;0
674;San Marino;0.034;2;D;0;0;;M;70
438;Liechtenstein;0.04;7;D;0;0;M;Fürst;0
336;Vatikanstadt;0.001;0.3;X;0.1;0;M;Papst;0
268;Georgien;3.7;33;A;21;1.7;;M;40
051;Armenien;3.0;25;D;45;4.5;;M;50
031;Aserbaidschan;10.2;75;X;65;4.5;;P;20
792;Türkei;86;1100;A;355;2.1;T;P;30
376;Israel;9.8;520;D;170;8;N;M;67
275;Palästina;5.4;18;A;0;0;;P;30
422;Libanon;5.5;20;A;60;3;;M;150
760;Syrien;23;20;X;100;4;;P;80
400;Jordanien;11.3;52;A;100;4.8;M;König;90
368;Irak;45;260;A;200;4.5;;M;45
364;Iran;90;400;X;610;2.5;;Oberster Führer;35
682;Saudi-Arabien;33;1100;X;257;7;M;König;26
784;Vereinigte Arabische Emirate;10;540;X;65;5;M;Präsident;30
634;Katar;2.7;220;X;17;4;M;Emir;40
414;Kuwait;4.3;160;X;17;5;M;Emir;5
048;Bahrain;1.5;45;X;18;3.5;M;König;120
512;Oman;4.6;105;X;43;6;M;Sultan;35
887;Jemen;34;20;X;40;4;;P;70
818;Ägypten;112;390;X;440;1.2;;P;90
434;Libyen;7;45;A;30;2;;M;10
788;Tunesien;12;50;A;36;2.5;;P;80
012;Algerien;46;260;A;140;8;;P;48
504;Marokko;37;150;A;195;4;M;König;70
156;China;1410;18500;X;2035;1.7;N;Staatspräsident;85
158;Taiwan;23.4;790;D;170;2.5;;P;30
392;Japan;124;4100;D;247;1.4;;M;250
410;Südkorea;51.7;1750;D;500;2.8;;P;52
408;Nordkorea;26;28;X;1280;25;N;Oberster Führer;0
496;Mongolei;3.4;20;D;10;0.8;;P;50
356;Indien;1440;3900;D;1450;2.4;N;M;83
586;Pakistan;245;375;A;650;2.8;N;M;75
050;Bangladesch;173;450;A;160;1.0;;M;38
144;Sri Lanka;22;85;D;260;1.7;;P;100
524;Nepal;30;42;D;95;1.2;;M;43
064;Bhutan;0.78;3;D;8;0;M;König;115
462;Malediven;0.52;7;D;4;1;;P;110
004;Afghanistan;42;17;X;150;2;;Emir;7
860;Usbekistan;36;100;X;48;3;;P;35
398;Kasachstan;20;260;X;39;1;;P;25
795;Turkmenistan;6.5;60;X;36;2;;P;5
762;Tadschikistan;10.3;13;X;9;1.5;;P;30
417;Kirgisistan;7.1;14;A;11;1.5;;P;45
704;Vietnam;100;470;X;450;2.2;;Generalsekretär;37
418;Laos;7.6;15;X;30;0.2;;P;110
116;Kambodscha;17;46;X;125;2;;M;30
764;Thailand;71;530;A;360;1.3;;M;63
104;Myanmar;54;65;X;150;4;;General;60
458;Malaysia;34;420;D;113;1;;M;65
702;Singapur;5.9;520;A;51;3;;M;170
096;Brunei;0.45;15;X;7;3;M;Sultan;3
360;Indonesien;278;1400;D;400;0.7;;P;40
608;Philippinen;115;460;D;145;1.2;;P;60
626;Osttimor;1.4;2;D;2;1.5;;M;10
036;Australien;27;1750;D;58;2;;M;50
554;Neuseeland;5.2;255;D;9;1.2;;M;45
598;Papua-Neuguinea;10.3;32;D;4;0.4;;M;50
242;Fidschi;0.93;5.5;D;4;1.3;;M;80
090;Salomonen;0.74;1.6;D;0;0;;M;20
548;Vanuatu;0.33;1.1;D;0;0;;M;45
882;Samoa;0.22;0.9;D;0;0;;M;35
776;Tonga;0.1;0.5;D;0.6;1;M;M;40
296;Kiribati;0.13;0.3;D;0;0;;P;15
583;Mikronesien;0.11;0.45;D;0;0;;P;15
584;Marshallinseln;0.04;0.28;D;0;0;;P;20
585;Palau;0.018;0.3;D;0;0;;P;80
520;Nauru;0.012;0.15;D;0;0;;P;20
840;Vereinigte Staaten;335;28000;D;1330;3.4;NT;P;122
124;Kanada;40;2200;D;68;1.3;T;M;107
484;Mexiko;130;1850;D;225;0.7;;P;50
320;Guatemala;18;110;A;18;0.4;;P;27
084;Belize;0.41;3;D;1.5;1;;M;60
340;Honduras;10.5;35;A;15;1.5;;P;45
222;El Salvador;6.3;34;A;25;1.5;;P;85
558;Nicaragua;7;17;X;12;0.6;;P;45
188;Costa Rica;5.2;90;D;0;0;;P;62
591;Panama;4.4;85;D;0;0;;P;60
192;Kuba;11;110;X;50;3;;P;120
388;Jamaika;2.8;19;D;4;1.3;;M;70
332;Haiti;11.7;25;A;0.5;0.1;;P;25
214;Dominikanische Republik;11.3;125;D;56;0.7;;P;60
044;Bahamas;0.41;14;D;1.5;0.8;;M;80
052;Barbados;0.28;6.5;D;0.6;0.6;;M;110
780;Trinidad und Tobago;1.5;28;D;4;1;;M;60
028;Antigua und Barbuda;0.094;2;D;0.2;0.5;;M;80
212;Dominica;0.073;0.65;D;0;0;;M;100
308;Grenada;0.12;1.3;D;0;0;;M;70
662;St. Lucia;0.18;2.4;D;0;0;;M;75
670;St. Vincent und die Grenadinen;0.1;1.1;D;0;0;;M;90
659;St. Kitts und Nevis;0.047;1.1;D;0.3;0;;M;55
170;Kolumbien;52;360;D;290;3;;P;55
862;Venezuela;28;100;X;120;1;;P;150
328;Guyana;0.8;25;D;3.4;1;;P;25
740;Suriname;0.62;4;D;2;0.8;;P;90
218;Ecuador;18;120;D;40;2;;P;55
604;Peru;34;270;D;80;1.1;;P;33
076;Brasilien;216;2200;D;360;1.1;;P;87
068;Bolivien;12.4;47;A;34;1.4;;P;85
600;Paraguay;6.9;43;D;14;1.0;;P;40
858;Uruguay;3.4;80;D;22;2;;P;62
032;Argentinien;46;640;D;72;0.6;;P;85
152;Chile;19.6;330;D;77;1.5;;P;40
566;Nigeria;225;250;A;143;0.6;;P;45
710;Südafrika;62;400;D;74;0.8;;P;75
231;Äthiopien;126;160;A;160;0.9;;M;40
404;Kenia;55;105;D;24;1.1;;P;70
834;Tansania;67;80;A;27;1;;P;45
800;Uganda;48;50;X;45;2;;P;50
646;Ruanda;14;14;X;33;1.3;;P;70
108;Burundi;13;3;X;30;2.5;;P;70
180;DR Kongo;105;70;X;135;1.5;;P;20
178;Republik Kongo;6;15;X;10;2;;P;95
024;Angola;36;85;X;107;1.3;;P;65
508;Mosambik;33;22;A;11;1.2;;P;95
716;Simbabwe;16;35;X;29;1;;P;90
894;Sambia;20.5;27;D;15;1.2;;P;110
454;Malawi;21;11;D;11;0.8;;P;85
072;Botswana;2.6;20;D;9;2.6;;P;25
516;Namibia;2.6;13;D;10;2.8;;P;65
748;Eswatini;1.2;4.6;X;3;2;M;König;40
426;Lesotho;2.3;2.3;D;2;1.5;;M;60
450;Madagaskar;30;16;A;13;0.6;;P;55
480;Mauritius;1.26;15;D;0;0.2;;M;80
690;Seychellen;0.1;2;D;0.4;1.3;;P;60
174;Komoren;0.85;1.3;A;0;0;;P;35
706;Somalia;18;11;A;20;2;;P;40
262;Dschibuti;1.1;4;X;10;3.5;;P;40
232;Eritrea;3.7;2.3;X;200;10;;P;160
729;Sudan;48;30;X;100;5;;General;250
728;Südsudan;11;5;X;50;4;;P;60
148;Tschad;18;13;X;33;2.5;;P;45
140;Zentralafrikanische Republik;5.7;2.8;X;9;1.5;;P;55
120;Kamerun;28;50;X;25;1;;P;45
266;Gabun;2.4;20;X;5;1.5;;P;70
226;Äquatorialguinea;1.7;12;X;1.5;1.5;;P;40
678;São Tomé und Príncipe;0.23;0.6;D;0.3;0.5;;M;60
562;Niger;27;17;X;33;2;;General;50
466;Mali;23;21;X;40;3.5;;General;55
854;Burkina Faso;23;20;X;15;4;;General;55
478;Mauretanien;4.9;11;A;16;2.5;;P;50
686;Senegal;18;31;D;14;1.5;;P;100
270;Gambia;2.7;2.3;D;1;0.5;;P;80
624;Guinea-Bissau;2.1;2;A;4;1.5;;P;80
324;Guinea;14;23;X;10;1.5;;General;40
694;Sierra Leone;8.6;4;D;9;0.6;;P;90
430;Liberia;5.4;4.5;D;2;0.6;;P;55
384;Elfenbeinküste;29;80;A;27;1;;P;58
288;Ghana;34;76;D;15;0.4;;P;80
768;Togo;9;9;X;13;2;;P;65
204;Benin;13.7;20;A;12;0.8;;P;55
132;Kap Verde;0.6;2.5;D;1;0.5;;M;115
`;

const COUNTRIES = {};
COUNTRY_TABLE.trim().split('\n').forEach(line => {
  const [id, name, pop, gdp, reg, sold, mil, flags, title, debt] = line.split(';');
  COUNTRIES[id] = {
    id, name,
    pop: +pop, gdp: +gdp, regime: reg,
    soldiers: +sold, milPct: +mil,
    nuclear: flags.includes('N'), nato: flags.includes('T'), eu: flags.includes('E'), monarchy: flags.includes('M'),
    title: title === 'K' ? 'Bundeskanzler' : title === 'P' ? 'Präsident' : title === 'M' ? 'Premierminister' : title,
    debtPct: +debt
  };
});

// ISO-Kürzel (für Flaggen)
const ISO2 = Object.fromEntries(`276 DE,250 FR,826 GB,380 IT,724 ES,620 PT,528 NL,056 BE,442 LU,756 CH,040 AT,372 IE,208 DK,752 SE,578 NO,246 FI,352 IS,616 PL,203 CZ,703 SK,348 HU,705 SI,191 HR,070 BA,688 RS,499 ME,008 AL,807 MK,XKX XK,300 GR,100 BG,642 RO,498 MD,804 UA,112 BY,643 RU,233 EE,428 LV,440 LT,196 CY,470 MT,020 AD,492 MC,674 SM,438 LI,336 VA,268 GE,051 AM,031 AZ,792 TR,376 IL,275 PS,422 LB,760 SY,400 JO,368 IQ,364 IR,682 SA,784 AE,634 QA,414 KW,048 BH,512 OM,887 YE,818 EG,434 LY,788 TN,012 DZ,504 MA,156 CN,158 TW,392 JP,410 KR,408 KP,496 MN,356 IN,586 PK,050 BD,144 LK,524 NP,064 BT,462 MV,004 AF,860 UZ,398 KZ,795 TM,762 TJ,417 KG,704 VN,418 LA,116 KH,764 TH,104 MM,458 MY,702 SG,096 BN,360 ID,608 PH,626 TL,036 AU,554 NZ,598 PG,242 FJ,090 SB,548 VU,882 WS,776 TO,296 KI,583 FM,584 MH,585 PW,520 NR,840 US,124 CA,484 MX,320 GT,084 BZ,340 HN,222 SV,558 NI,188 CR,591 PA,192 CU,388 JM,332 HT,214 DO,044 BS,052 BB,780 TT,028 AG,212 DM,308 GD,662 LC,670 VC,659 KN,170 CO,862 VE,328 GY,740 SR,218 EC,604 PE,076 BR,068 BO,600 PY,858 UY,032 AR,152 CL,566 NG,710 ZA,231 ET,404 KE,834 TZ,800 UG,646 RW,108 BI,180 CD,178 CG,024 AO,508 MZ,716 ZW,894 ZM,454 MW,072 BW,516 NA,748 SZ,426 LS,450 MG,480 MU,690 SC,174 KM,706 SO,262 DJ,232 ER,729 SD,728 SS,148 TD,140 CF,120 CM,266 GA,226 GQ,678 ST,562 NE,466 ML,854 BF,478 MR,686 SN,270 GM,624 GW,324 GN,694 SL,430 LR,384 CI,288 GH,768 TG,204 BJ,132 CV`.split(',').map(s => s.split(' ')));
