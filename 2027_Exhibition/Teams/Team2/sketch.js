// =============================================================
//  Reactive Signs – «I contain multitudes»
//  Prototyp «From Swarm to Silence» – Version 3.8 (Basis 3.5 von Gil; ohne Teilen/Explosion und Sog, Mitdrehen, weit weg keine Angreifer)
//  p5.js 2.0 + Poster-Library
//
//  When a screen gets too loud, we instinctively step back …
//
//  nah dran     → SWARM: dicht, hell, nervös. Alles zittert, die Haare schlagen aus,
//                 zusätzliche Formen drängen sich dazu, Glühpunkte schiessen herum.
//  zurückgehen  → SILENCE: die meisten Formen sinken ins Dunkel, die grossen atmen langsam.
//                 Einzelne Striche lösen sich (Loslassen) und treiben davon.
//  Mitdrehen   → geht man seitlich, drehen sich die Formen um die eigene Achse mit (3D), v. a. weit weg.
//  (ausgeschaltet) stillstehen → SOG: wer einige Sekunden ganz ruhig steht, zieht den Raum in einen
//                 langsamen Wirbel. Vordere Formen kreisen schneller als hintere, alles wird
//                 in die Tiefe gezogen, gelöste Haare strömen mit. Bewegt man sich, gleitet
//                 alles zurück.
//  Angriff      → kein Void mehr: der Bereich der Person wird von Formen gespürt und angegriffen.
//                 Je näher/grösser, desto mehr Formen drängen heran, stossen zu, prallen ab.
//  ganz nah     → Bild und Formen invertieren und flackern (höchstens 3 Wechsel pro Sekunde).
//  (ausgeschaltet) rechts → die Formen teilen sich; ganz rechts explodieren sie (Druckwelle, Splitter).
//  Zeit-Echo    → jedes Bild hallt nach (gezoomt, gedreht): nah unruhig, im Sog ein Tunnel.
//  Spiegelraum  → im Sog wird der Raum dreifach gespiegelt (Kaleidoskop).
//
//  Neu in 3.0
//  - Raum: jede Form hat eine Tiefe, wandert langsam nach vorn/hinten. Parallaxe um eine
//    Fokus-Ebene: vordere Formen bewegen sich gegen die Person, hintere mit ihr.
//    Die hinteren treiben zusätzlich langsam seitwärts (eigene Strömung).
//  - 3D-Formen: jede Form dreht sich langsam um ihre senkrechte Achse und kippt leicht.
//    Ein Teil der langen Haare wird jedes Frame in 3D gerechnet (verkürzt sich, wenn es
//    nach vorn/hinten zeigt) und schwingt für sich – mit eigenem Tempo, wellenförmig
//    vom Ansatz zur Spitze. Der Kern besteht aus einer vorderen und hinteren Schicht,
//    die sich gegeneinander verschieben.
//  - Licht: eine imaginäre Lichtquelle (links oben, leicht von vorn). Striche auf der
//    Lichtseite sind hell, auf der Schattenseite dunkel; zusätzlich ist jeder Strich etwas
//    heller oder dunkler, einzelne glänzen.
//  - Halo: die kleinen Formen haben einen schwach leuchtenden Punkt mit weichem Hof.
//
//  Tasten: d → Messwerte   p → Auflösung (1 / 0.75 / 0.5)   s → Bild speichern
//          g → Sog ein/aus (zum Testen, ohne stillzustehen)   b → Tiefenschärfe ein/aus
//          i → Invertieren/Flackern ein/aus
// =============================================================

// ---------- Formen ----------
const COUNT = 34;               // kleine Formen
const BIG = 7;                  // grosse
const BIG_SIZE = [1.3, 2.1];    // Grösse der grossen
const BIG_GAP = 0.55;           // so viel Abstand halten die grossen zueinander (Anteil ihrer Grösse)
const SIZE_RANGE = [0.55, 1.15];// Grösse der kleinen
const LAYOUT_SEED = 3;          // andere Zahl = andere Verteilung
const HAIRS = 170;              // Striche pro kleiner Form (kostet nur beim Start)
const HAIRS_BIG = 700;          // Striche pro grosser Form
const LONG_SHARE = 0.14;        // Anteil langer, geschwungener Haare (der Rest bildet den dichten Kern)
const CURL = 0.15;              // wie stark sich die langen Haare biegen (pro Strich)
const HAIR_W = 3.0;             // Dicke der langen Haare am Ansatz (Pixel bei eurem Canvas); zur Spitze hin dünner
const CORE_PX = 3.2;            // Dicke der Kern-Striche (Pixel)
const CORE_SWIRL = 1.0;         // wie verwirbelt der Kern ist (0 = streng strahlenförmig)
const HAIR_PX = 1.2;            // nie dünner als so viele Pixel (sonst zerfällt die Bleistift-Textur in Punkte)
const CORE_POW = 0.9;           // Verteilung im Kern (1 = gleichmässig, grösser = dichter zur Mitte)
const STAMP_POOL = 14;          // so viele verschiedene kleine Formen (dann leicht gedreht wiederverwendet)
const DANDELION_SIZE = 0.53;    // Gesamtgrösse aller Formen (vorher 0.45)
const STROKE_SIZE = 0.36;
const CORE_SIZE = 0.1;          // Grösse vom leuchtenden Kern
const MAX_STAMP = 700;          // max. Bildgrösse einer vorgezeichneten Form (Pixel)

// ---------- 3D: Formen drehen, Haare schwingen einzeln ----------
const LIVE_SMALL = 8;           // so viele lange Haare pro kleiner Form werden jedes Frame in 3D gerechnet
const LIVE_BIG = 30;            // … pro grosser Form (mehr = lebendiger, aber langsamer)
const LIVE_PICK = 0.55;         // Wahrscheinlichkeit, mit der ein langes Haar «lebendig» wird
const LIVE_SEGS = 4;            // so viele Striche hat ein bewegtes Haar höchstens
const SWAY = 0.16;              // wie stark jedes Haar für sich schwingt (Winkel)
const SWAY_WILD = 3.2;          // nah: so viel stärker
const SWAY_SPEED = [0.12, 0.45];// Tempo-Bereich – jedes Haar hat sein eigenes
const YAW_SPEED = 0.07;         // Drehung um die senkrechte Achse (rad/s) – ruhig
const YAW_WILD = 1.0;           // … nah
// Mitdrehen: geht man seitlich, drehen sich die Formen um ihre eigene Achse mit – als ginge man
// um echte Körper im Raum herum. Am stärksten, wenn man weiter weg steht.
const YAW_FOLLOW = 2.6;         // so weit drehen sie sich, wenn man von ganz links nach ganz rechts geht (Winkel)
const YAW_FOLLOW_NEAR = 0.35;   // nah drehen sie sich nur so viel davon mit (dort greifen sie ja an)
const YAW_FOLLOW_SMOOTH = 1.0;  // wie träge sie mitdrehen (Sekunden) – nicht ruckartig
const PITCH = 0.35;             // Kippen nach vorn/hinten
const ROLL = 0.12;              // leichtes Pendeln in der Bildebene
const SHELL_PAR = 0.06;         // vordere/hintere Kernschicht verschieben sich gegeneinander (Tiefe im Kern)
const SHELL_SCALE = 0.06;       // die gerade vordere Kernschicht ist so viel grösser (Perspektive)
const BACK_DIM = 0.5;           // die gerade hintere Kernschicht ist so viel dunkler
const TUMBLE_SHARE = 0.4;       // so viele kleine Formen überschlagen sich langsam nach hinten (drehen sich weg und wieder zu)
const TUMBLE_BIG = 0.3;         // … Anteil bei den grossen
const TUMBLE_SPEED = [0.12, 0.32]; // rad/s
const TRAVEL_SHARE = 0.35;      // so viele Formen reisen langsam weit in die Tiefe und wieder nach vorn
const Z_TRAVEL = 0.5;           // … so weit
const TRAVEL_SPEED = [0.06, 0.14]; // … so schnell (rad/s → eine Reise dauert 45–100 s)
const PERSPECTIVE = 0.3;        // vordere Haare einer Form grösser als hintere
const DEPTH_DIM = 0.3;          // hintere Haare einer Form dunkler

// ---------- Licht ----------
const LIGHT = [-0.55, -0.7, 0.45]; // Richtung zur Lichtquelle (x rechts, y unten, z zum Betrachter): links oben, leicht von vorn
const SHADE_DARK = 0.22;        // Helligkeit auf der Schattenseite
const SHADE_BRIGHT = 1.45;      // … auf der Lichtseite
const LIGHT_POW = 1.6;          // wie hart der Übergang ist (grösser = mehr Schatten)
const STROKE_VAR = [0.6, 1.3];  // jeder Strich etwas heller/dunkler
const HIGHLIGHT = 0.06;         // Anteil einzelner sehr heller Striche (Glanz)

// ---------- Halo der kleinen ----------
const HALO = true;
const HALO_SIZE = 0.55;         // Radius des Hofs im Verhältnis zur Form
const HALO_ALPHA = 0.2;         // Helligkeit des Hofs
const HALO_DOT = 0.75;          // Helligkeit des Punkts in der Mitte
const HALO_DOT_SIZE = 0.011;    // Grösse des Punkts (Anteil der Breite)
const HALO_PULSE = 0.5;         // Tempo des leisen Pulsierens
const HALO_DEEP = 0.6;          // die hinteren: Halo schwächer

// ---------- Nah: Swarm ----------
const CALM_UNTIL = 0.3;         // bis hier ruhig (0 = weit weg, 1 = nah)
const WILD_FROM = 0.8;          // ab hier ganz unruhig
const JITTER = 0.011;           // Zittern der ganzen Form (Anteil der Breite)
const SHAKE = 0.07;             // Hin-und-her-Drehen
const SHAKE_VAR = [0.4, 1.8];   // jede Form zittert unterschiedlich stark …
const SHAKE_SPEED = [0.5, 1.8]; // … und unterschiedlich schnell
const SHAKE_BURST = 2.5;        // ab und zu ein heftiger Stoss (pro Form zu eigenen Zeiten)
const PULSE = 0.08;             // nah: jede Form pulsiert (Grösse ±) …
const PULSE_LIGHT = 0.45;       // … und leuchtet dabei auf
const PULSE_SPEED = [0.8, 2.4]; // Schläge pro Sekunde – jede Form ihr eigenes Tempo
const DANCE_SPEED = 5.5;        // Tempo vom Zittern (klein = weich, gross = nervös)
const VARIANT = 0.12;           // Unterschied der zwei Varianten jeder Form → Kern «zuckt»
const TWITCH = 0.55;            // nah: plötzliches Ausschlagen einzelner Haare
const CROWD = 95;               // zusätzliche kleine, zittrige Formen, die nah dazukommen (der Screen wird voll)
const CROWD_SIZE = [0.4, 1.2];
const SWARM_RATE = 35;          // nah: so viele Haare pro Sekunde schwirren schnell durchs Bild
const SWARM_MAX = 80;           // … höchstens so viele gleichzeitig
const SWARM_SPEED = 0.45;       // … so schnell (Anteil der Breite pro Sekunde)
const WILD_LEVEL = 1.0;         // Helligkeit nah
const BASE_LEVEL = 0.75;        // Helligkeit mittel

// ---------- Weit: Silence ----------
const SILENCE_START = 0.5;      // ab hier (beim Zurückgehen) wird es still
const SILENCE_FULL = 0.12;      // hier ist es ganz still
const SILENT_BIG = 0.8;         // Helligkeit der grossen in der Stille
const SILENT_SMALL = 0.45;      // … der kleinen (werden leiser, bleiben aber da)
const SILENT_DEEP = 0.22;       // … der ganz hinteren
const BREATH = 0.025;           // die grossen atmen in der Stille ganz leicht (Grösse ±)
const CALM_GROW = 0.06;         // in der Stille etwas grösser

// ---------- Loslassen ----------
const SEEDS = 90;               // so viele gelöste Striche gleichzeitig (max)
const SEED_RATE = 5;            // pro Sekunde lösen sich so viele (in voller Stille)
const SEED_SPEED = 0.008;       // Tempo (Anteil der Breite pro Sekunde) – gaaanz langsam
const SEED_RISE = 0.6;          // wie stark sie nach oben treiben (0 = nur nach aussen)
const SEED_LIFE = [12, 22];     // so viele Sekunden treiben sie, bevor sie verblassen
const SEED_GLOW = 0.4;          // kleines Leuchten am Kopf (0 = aus)

// ---------- Sog (wenn die Person stillsteht) ----------
const SOG = false;              // Sog beim Stillstehen (Wirbel, Spiegelraum) – ausgeschaltet (Version 3.6)
const SOG_AFTER = 12;           // nach so vielen Sekunden Stillstehen beginnt der Sog
const STILL_PX = 5;             // Bewegung unter so vielen Pixeln (Tracking) zählt als stillstehen
const SOG_MIN_NEAR = 0;         // nur wenn die Person mindestens so nah ist (0 = immer)
const SOG_IN = 2.5, SOG_OUT = 1.5; // Sekunden zum Einsetzen / Auflösen
const SOG_CENTER_Y = 0.42;      // Höhe des Wirbelzentrums (Anteil der Höhe); seitlich folgt es der Person ein wenig
const SOG_SWIRL = 0.28;         // Drehtempo (innen schneller als aussen)
const SOG_PULL = 0.07;          // so stark wird alles zur Mitte gezogen (klein = bleibt über den ganzen Screen verteilt)
// Im Sog löst sich der Schatten der Person auf: die Formen nehmen sie nicht mehr wahr.
const SOG_INFALL = 0.08;        // so schnell spiralen die kleinen nach innen (pro Sekunde; 0.05 = ein Weg dauert ~20 s)
const SOG_R = 0.95;             // am Rand tauchen sie wieder auf (1 = genau am Bildrand)
// Trichter: am Rand kommen die Formen ganz nah (gross, unscharf), zur Mitte stürzen sie tief hinein
const SOG_NEAR_Z = -0.12;       // Tiefe am Rand (< 0 = vor allem anderen)
const SOG_FAR_Z = 1.3;          // Tiefe in der Mitte
const SOG_TILT = 1.2;           // der Trichter kippt im Raum hin und her (Winkel) → wirkt wie eine schräge Scheibe
const SOG_TILT_Z = 0.5;         // … die hochgekippte Seite kommt so viel näher, die andere geht weiter weg
const SOG_PRECESS = 0.12;       // die Kipp-Achse dreht sich langsam (rad/s)
const SOG_WANDER = 0.07;        // die Mitte des Trichters wandert langsam umher
const SOG_ECHO = 0.14;          // Nachbilder: so hell sind die Echos hinter jeder Form
const SOG_TRAIL = 4;            // … so viele
const SOG_TRAIL_DT = 0.09;      // … in diesem Zeitabstand (s)
const SOG_REVERSE = 0.13;       // der Wirbel bremst, kehrt um und dreht wieder an (Tempo der Umkehr)
const SOG_WAVE = 0.3;           // Wellen laufen durch den Trichter: Formen schwellen nacheinander an
const SOG_STRETCH = 1.3;        // im Sog werden die Haare lang wie Flammen …
const SOG_TWIST = 0.35;         // … und drehen sich spiralig ein
const KALEIDO = 0.22;           // Spiegelraum: so hell sind die gespiegelten/gedrehten Kopien (0 = aus)
const SOG_COUNTER = 0.6;        // die hintere Ebene dreht gegenläufig, so schnell (0 = steht, 1 = gleich schnell)
const SOG_BRIGHT = 0.2;         // im Sog leuchten die kleinen so viel heller (0.7 = +70 %)
const SOG_SPIN = 0.6;           // Formen drehen sich im Sog schneller
const SOG_LEAN = 0.55;          // Haare legen sich in die Strömung
const SOG_SEEDS = 6;            // so viele Haare pro Sekunde lösen sich zusätzlich und strömen mit
const SOG_INFLOW = 0.015;       // Glühpunkte/Haare werden so schnell nach innen gezogen (Anteil Breite/s)

// ---------- Angriff (statt Void) ----------
const ATTACK_FROM = 0.35;       // ab dieser Nähe spüren die Formen die Person (davor ist es ruhig: keine Angreifer)
const ATTACK_FULL = 0.85;       // hier greifen sie voll an
const ATTACKERS = 80;           // so viele Formen stossen auf die Person zu (bei vollem Angriff)
const ATTACK_SIZE = [0.45, 1.0];// Grösse der Angreifer
const ATTACK_SPEED = 1.3;       // Tempo beim Zustossen (Anteil Breite/s)
const ATTACK_PULL = 0.55;       // die normalen Formen rücken so stark zur Person (Anteil des Abstands)
const ATTACK_RANGE = 0.35;      // … aus diesem Umkreis (Anteil Breite)
const ATTACK_LUNGE = 0.8;       // … und stossen ab und zu ruckartig vor
const CROWD_PULL = 0.8;         // die nahen Zusatzformen drängen sich so stark auf die Person
const ATTACK_LEAN = 0.7;        // die Haare greifen nach der Person
const ATTACK_GLOW = 0.2;        // der Bereich der Person glimmt (pulsierend)
const SPARK = 0.7;              // Aufblitzen bei jedem Treffer (0 = aus)

// ---------- Invertieren (ganz nah) ----------
const INVERT = true;
const INVERT_FROM = 0.82;       // ab dieser Nähe beginnt das Invertieren/Flackern
const INVERT_MAX = 0.7;         // ganz nah ist das Bild so viel der Zeit invertiert
const FLICKER_MIN = 0.34;       // frühestens nach so vielen Sekunden wechselt es wieder (max. ~3 Wechsel/s,
                                // schonend für lichtempfindliche Menschen – nicht kleiner machen)

// ---------- Explosion (ganz rechts) ----------
const EXPLODE_FROM = 0.88;      // ab hier (noch weiter rechts als das Teilen) explodieren die Formen
const EXPLODE_FULL = 0.97;
const EXPLODE_DIST = 2.2;       // die Teile fliegen so viel weiter auseinander
const EXPLODE_PARTS = 2;        // so viele Teile kommen pro Form dazu
const EXPLODE_SHARDS = 70;      // Haar-Splitter pro Sekunde
const SHOCK = 0.12;             // Druckwelle beim Zünden (Anteil Breite)

// ---------- Zeit-Echo (jedes Bild hallt nach) ----------
const ECHO = true;
const ECHO_WILD = 0.35;         // nah: so stark hallt es nach (0–1)
const ECHO_SOG = 0.6;           // im Sog
const ECHO_EXPLODE = 0.55;      // bei der Explosion
const ECHO_ZOOM = 0.008;        // nah: jedes Echo wird so viel grösser (zieht nach aussen, zur Person hin)
const ECHO_ZOOM_SOG = 0.012;    // im Sog: Tunnel – die Echos fliegen nach aussen auf einen zu
const ECHO_ROT_SOG = 0.02;      // … und dreht sich (rad pro Frame)

// ---------- Teilen (Person ganz rechts) ----------
const SPLIT = false;            // Teilen/Explodieren ganz rechts – ausgeschaltet (Version 3.6)
const SPLIT_FROM = 0.72;        // ab hier (0 = links, 1 = rechts) beginnen die Formen sich zu teilen
const SPLIT_FULL = 0.9;         // hier sind sie ganz geteilt
const SPLIT_DIST = 0.5;         // so weit wandern die Teile auseinander (Anteil der Formgrösse)
const SPLIT_SCALE = 0.78;       // Grösse jedes Teils (bei 2 Teilen)
const SPLIT_SCALE3 = 0.66;      // … bei 3 Teilen
const SPLIT_THREE = 0.3;        // so viele kleine Formen teilen sich in drei statt zwei
const SPLIT_RATE = 0.025;       // wie schnell sie sich teilen / wieder zusammenfinden

// ---------- Bereich der Person ----------
// Grösse aus echten Massen: eine Person (PERSON_M) steht vor dem Screen
const SCREEN_W_M = 1.0, SCREEN_H_M = 2.5;   // Screen in Metern
const SCREEN_BOTTOM_M = 0;      // wie hoch über dem Boden der Screen beginnt (Meter)
const PERSON_M = 1.75;          // Körpergrösse
const SHOULDER_M = 0.42;        // Schulterbreite des Schattens
const VOID_SHAPE = 3;           // Form: 2 = Ellipse, 3 = eher Schultern/Kopf (wie ein Schatten), 4 = kastig
const VOID_FAR = [0.78, 0.72];  // weit weg: Höhe/Breite im Verhältnis zu nah (etwas kleiner)
const VOID_HEIGHT_NEAR = (PERSON_M - SCREEN_BOTTOM_M) / SCREEN_H_M;
const VOID_WIDTH_NEAR = SHOULDER_M / SCREEN_W_M / Math.pow(1 - Math.pow((PERSON_M - 0.3 - SCREEN_BOTTOM_M) / (PERSON_M - SCREEN_BOTTOM_M), VOID_SHAPE), 1 / VOID_SHAPE);
const VOID_HEIGHT_FAR = VOID_HEIGHT_NEAR * VOID_FAR[0], VOID_WIDTH_FAR = VOID_WIDTH_NEAR * VOID_FAR[1];
const VOID_RETURN = 0.6;        // wie schnell alles nach einem Stoss/Sog zurückgleitet
const VOID_SMOOTH = 0.05;

// ---------- Glühpunkte ----------
const FIREFLIES = 60;
const FF_SPEED = 0.004, FF_SPEED_NEAR = 0.22;
const FF_TRAIL = 1;
const FF_SIZE = 2.4, FF_BRIGHT = 0.8;
const FF_BLINK = [0.25, 0.7];
const FF_SILENT = 0.5;          // Helligkeit in der Stille

// ---------- Raum ----------
const CALM_SLOW = 0.35;         // weit weg läuft alles langsamer
const DEEP_COUNT = 44;          // Formen weit hinten
const DEEP_Z = [0.6, 1.5];      // so weit hinten liegen sie (1 = bisher ganz hinten, darüber noch weiter)
const DEPTH_NEAR = 1.3;         // Grösse ganz vorne (Tiefe 0)
const DEPTH_K = 4;              // Perspektive: je grösser, desto schneller werden Formen nach hinten klein
const FOG = 1.5;                // Nebel: je grösser, desto schneller werden Formen nach hinten dunkel
const PERSP_POS = 0.3;          // hintere Formen rücken zum Fluchtpunkt (Mitte) zusammen → Raumtiefe
const VP_Y = 0.45;              // Höhe des Fluchtpunkts
const SMALL_LEVEL = 0.72;       // die kleinen Formen sind so viel weniger hell als die grossen
const DOF = true;               // Tiefenschärfe: hinten leicht unscharf, ganz vorne sehr unscharf
const BLUR_DEEP = 2.5;          // Unschärfe hinten (Pixel im vorgezeichneten Bild)
const BLUR_FORE = 9;            // Unschärfe der Formen ganz vorne
const FORE_COUNT = 4;           // grosse, unscharfe Formen ganz nah vor der Kamera (zwischen Person und Screen)
const FORE_SIZE = [1.1, 1.7];
const FORE_Z = [-0.45, -0.2];   // Tiefe (< 0 = vor allen anderen)
const FORE_ALPHA = 0.32;        // Helligkeit
const FORE_FLOW = 0.008;        // treiben langsam seitwärts durchs Bild
const PARALLAX = 0.16;          // wie stark sich die Ebenen gegeneinander verschieben, wenn die Person seitlich geht
const FOCUS_Z = 0.4;            // diese Tiefe steht still; davor bewegt sich alles gegen, dahinter mit der Person
const Z_DRIFT = 0.18;           // Formen wandern langsam nach vorn/hinten (werden grösser/kleiner, heller/dunkler)
const Z_DRIFT_SPEED = 0.02;
const DEEP_FLOW = -0.006;       // die hinteren treiben langsam seitwärts (Anteil Breite/s, − = nach links)
const ZOOM_NEAR = 0.12;

// ---------- Technik ----------
const BRIGHTNESS = 150;         // Deckkraft eines Strichs (0–255) – Überlagerungen addieren sich zu Weiss
const SMOOTHING = 0.03;
const MIRROR_X = true;          // bei euch ist links/rechts vertauscht
const PIXEL_DENSITY = 1;
const SHOW_HUD = true;

const ATLAS_COLS = 4, CELL_W = 256, CELL_H = 48, STROKE_COUNT = 73;
const STROKE_END = [1.0,0.91,0.97,0.85,0.75,0.7,0.69,0.67,0.6,0.59,0.59,0.52,0.5,0.48,0.48,0.48,0.46,0.45,0.41,0.4,0.38,0.38,0.34,0.35,0.34,0.33,0.33,0.33,0.33,0.33,0.33,0.3,0.29,0.29,0.3,0.29,0.29,0.29,0.28,0.28,0.27,0.26,0.26,0.24,0.24,0.24,0.23,0.23,0.22,0.22,0.22,0.21,0.22,0.21,0.21,0.2,0.2,0.2,0.2,0.2,0.19,0.19,0.2,0.19,0.2,0.18,0.18,0.18,0.18,0.18,0.18,0.18,0.18];
const STROKE_Y = [[7,40],[0,48],[10,38],[13,34],[14,33],[8,40],[6,42],[12,36],[4,43],[15,32],[5,42],[2,46],[15,33],[6,42],[8,40],[13,34],[13,35],[16,32],[7,41],[14,33],[13,34],[16,32],[14,34],[15,33],[13,35],[17,30],[19,29],[16,32],[16,32],[16,31],[14,33],[16,31],[16,31],[17,30],[15,32],[16,31],[17,31],[16,31],[18,29],[16,32],[15,32],[18,30],[18,30],[17,31],[18,30],[16,32],[13,34],[15,33],[17,30],[17,31],[17,30],[16,31],[15,33],[13,34],[16,32],[17,31],[18,30],[16,31],[15,32],[15,33],[18,30],[18,30],[16,31],[15,32],[18,29],[17,30],[18,29],[17,31],[17,31],[17,30],[19,29],[19,29],[16,32]];
// lange Striche für die Haare (ohne Kreuzungen)
const LONG_SPRITES = [0, 3, 4, 7, 9, 12, 15, 16, 17, 19, 20, 21, 23, 24, 25, 27, 28, 29, 30, 31, 33, 35];

// ---------- intern ----------
let atlasSrc = null, glow = null, haloImg = null;
let dands = [], flies = [], stamps = [], seeds = [];
let person = { x: 0.5, near: 0.5 };
let wild = 0, calm = 0, level = 1;
let lastMove = 0, stillFor = 0, prevX = 0, prevY = 0;
let showHud = SHOW_HUD;
let T = 0, DT = 0, seedAcc = 0, swarmAcc = 0, slowT = 0, hairT = 0;
let sog = 0, sogE = 0, sogPhase = 0, sogSpin = 0, sogForce = false, dofOn = DOF, split = 0, splitE = 0;
let attack = 0, explode = 0, explodeE = 0, shockT = 9, shardAcc = 0, flash = 0;
let inv = false, invAmt = 0, invNext = 0, invOn = INVERT;
let sogRev = 1, attackers = [], sparks = [], fb = null, fbg = null, fbValid = false, echoAmt = 0;
const sogC = { x: 0.5, y: SOG_CENTER_Y };
let calls = 0, jsMs = 0, fpsSmooth = 60, bakeMs = 0, liveCount = 0;
let ctx, PD, noLive = false;
const LN = Math.hypot(LIGHT[0], LIGHT[1], LIGHT[2]);
const LX = LIGHT[0] / LN, LY = LIGHT[1] / LN, LZ = LIGHT[2] / LN;

async function setup() {
  createPosterCanvas();
  pixelDensity(PIXEL_DENSITY);
  ctx = drawingContext;
  PD = pixelDensity();
  prevX = poster.position.x; prevY = poster.position.y;
  const img = await loadImage('strokes.png');
  atlasSrc = img.canvas || img.elt || img;
  let t0 = performance.now();
  makeGlows();
  layout();
  bakeAll();
  makeAttackers();
  bakeMs = performance.now() - t0;
  randomSeed(millis() + 1);
}

// ---------- Hilfen ----------
function ease(x) { return x * x * (3 - 2 * x); }
function wob(seed, t) { return (noise(seed, t) - 0.5) * 2; }
function wrapM(v, m) { const s = 1 + 2 * m; return (((v + m) % s) + s) % s - m; }
// Licht: n = Richtung (Einheitsvektor), in welche ein Strich zeigt → Helligkeitsfaktor
function shade(x, y, z) {
  const l = x * LX + y * LY + z * LZ;
  return SHADE_DARK + (SHADE_BRIGHT - SHADE_DARK) * Math.pow((l + 1) / 2, LIGHT_POW);
}
function strokeVar() { return random() < HIGHLIGHT ? random(1.5, 1.9) : random(STROKE_VAR[0], STROKE_VAR[1]); }
// Drehmatrix: erst um die senkrechte Achse (yaw), dann kippen (pitch), dann in der Bildebene (roll)
function rotMat(yaw, pitch, roll) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const a = [cy, 0, sy], b = [sp * sy, cp, -sp * cy], c = [-cp * sy, sp, cp * cy];
  return [cr * a[0] - sr * b[0], cr * a[1] - sr * b[1], cr * a[2] - sr * b[2],
          sr * a[0] + cr * b[0], sr * a[1] + cr * b[1], sr * a[2] + cr * b[2],
          c[0], c[1], c[2]];
}
function rot3(M, v) {
  return [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
}

// Zeichnet einen eurer Striche von (x,y) in Richtung a. thick = Dicke (1 = wie im Scan).
function stroke1(g, k, ox, oy, x, y, a, len, sprite, flip, alpha, thick = 1) {
  if (len < 1 || alpha <= 0.003) return;
  g.globalAlpha = Math.min(1, alpha);
  const c = Math.cos(a) * k, s = Math.sin(a) * k;
  g.setTransform(c, s, -s * flip, c * flip, ox + x * k, oy + y * k);
  const e = STROKE_END[sprite], y0 = STROKE_Y[sprite][0], y1 = STROKE_Y[sprite][1];
  const h = Math.max(len * CELL_H / CELL_W * thick, HAIR_PX * CELL_H / (y1 - y0));
  g.drawImage(atlasSrc, (sprite % ATLAS_COLS) * CELL_W, Math.floor(sprite / ATLAS_COLS) * CELL_H + y0, CELL_W * e, y1 - y0,
    0, -h / 2 + h * y0 / CELL_H, len * e, h * (y1 - y0) / CELL_H);
  calls++;
}

// wie stroke1, aber mit sichtbarer Länge und Dicke in Pixeln
function strokeVis(g, k, ox, oy, x, y, a, vis, sp, flip, alpha, px) {
  const len = vis / STROKE_END[sp], span = STROKE_Y[sp][1] - STROKE_Y[sp][0];
  if (len < 1) return;
  stroke1(g, k, ox, oy, x, y, a, len, sp, flip, alpha, px / (len * span / CELL_W));
}

function newCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.ceil(w)); c.height = Math.max(2, Math.ceil(h));
  const g = c.getContext('2d');
  g.globalCompositeOperation = 'lighter';
  return [c, g];
}

// ---------- Layout (locker, unregelmässig, sehr unterschiedliche Grössen) ----------
function layout() {
  randomSeed(LAYOUT_SEED);
  let asp = height / width, taken = [];
  let bandOrder = shuffle([...Array(BIG).keys()]);
  let side = random() < 0.5 ? 0 : 1;
  for (let i = 0; i < BIG; i++) {
    let band = bandOrder[i], best = null, bestD = -Infinity;
    for (let k = 0; k < 30; k++) {
      let left = (band + side) % 2 === 0;
      let c = { x: left ? random(0.08, 0.45) : random(0.55, 0.92), y: (band + random(0.2, 0.8)) / BIG, size: random(BIG_SIZE[0], BIG_SIZE[1]) };
      let dmin = Infinity;
      for (let t of taken) dmin = min(dmin, dist(c.x, c.y * asp, t.x, t.y * asp));
      if (dmin > bestD) { bestD = dmin; best = c; }
    }
    taken.push(best);
  }
  let rad = (sz) => sz * DANDELION_SIZE * (sz > SIZE_RANGE[1] ? 0.35 : 0.22);
  for (let i = 0; i < COUNT; i++) {
    let sz = random(SIZE_RANGE[0], SIZE_RANGE[1]), best = null, bestD = -Infinity;
    for (let k = 0; k < 4; k++) {
      let c = { x: random(0.05, 0.95), y: random(0.02, 0.98), size: sz };
      let dmin = Infinity;
      for (let t of taken) dmin = min(dmin, dist(c.x, c.y * asp, t.x, t.y * asp) - rad(t.size) - rad(sz));
      if (dmin > bestD) { bestD = dmin; best = c; }
    }
    taken.push(best);
  }
  let groups = [];
  for (let g = 0; g < 6; g++) groups.push({ x: random(0.1, 0.9), y: random(0.05, 0.95) });
  for (let i = 0; i < DEEP_COUNT; i++) {
    let c = random() < 0.55
      ? (g => ({ x: g.x + randomGaussian() * 0.09, y: g.y + randomGaussian() * 0.04 }))(random(groups))
      : { x: random(0.02, 0.98), y: random(0.01, 0.99) };
    taken.push({ x: constrain(c.x, 0.02, 0.98), y: constrain(c.y, 0.01, 0.99), size: random(0.35, 1.6), deep: true });
  }
  for (let i = 0; i < CROWD; i++)
    taken.push({ x: random(0.02, 0.98), y: random(0.01, 0.99), size: random(CROWD_SIZE[0], CROWD_SIZE[1]), crowd: true });
  for (let i = 0; i < FORE_COUNT; i++)
    taken.push({ x: (i + random(0.2, 0.8)) / FORE_COUNT, y: random(0.1, 0.9), size: random(FORE_SIZE[0], FORE_SIZE[1]), fore: true });

  for (let c of taken) {
    let big = !c.deep && !c.crowd && !c.fore && c.size > SIZE_RANGE[1];
    let front = !c.deep && !c.crowd && !c.fore;
    let tumble = front && random() < (big ? TUMBLE_BIG : TUMBLE_SHARE);
    dands.push({
      x: c.x, y: c.y, size: c.size, big,
      deep: !!c.deep, crowd: !!c.crowd, fore: !!c.fore, front,
      dz: c.fore ? random(FORE_Z[0], FORE_Z[1]) : c.crowd ? random(0.05, 0.6) : c.deep ? random(DEEP_Z[0], DEEP_Z[1]) : big ? random(0, 0.15) : random(0.1, 0.7),
      tumble, pitchT: random(TWO_PI), tumbleV: random([-1, 1]) * random(TUMBLE_SPEED[0], TUMBLE_SPEED[1]),
      travel: (front && !big || c.deep) && random() < TRAVEL_SHARE,
      travelPh: random(TWO_PI), travelV: random(TRAVEL_SPEED[0], TRAVEL_SPEED[1]),
      drift: random(1000), seed: random(1000), rs: random(1000),
      spin: random([-1, 1]) * random(0.6, 1.3),
      flip: 1,                   // nicht spiegeln: sonst käme das Licht von der falschen Seite
      appear: random(0.5),
      fade: random(),
      sogU: 0, sogAng: 0, sogInit: false, sogWrap: false, sogVis: 1, sogTiltZ: 0, trail: [], trailT: 0,
      parts: 2, splitA: random(TWO_PI),
      yaw: random(TWO_PI),       // Drehung um die senkrechte Achse (3D)
      flow: 0, flowV: random(0.5, 1.5),
      shakeA: random(SHAKE_VAR[0], SHAKE_VAR[1]), shakeF: random(SHAKE_SPEED[0], SHAKE_SPEED[1]), sh: random(100),
      pulseF: random(PULSE_SPEED[0], PULSE_SPEED[1]), pp: random(TWO_PI), beat: 0,
      dx: 0, dy: 0, cx: 0, cy: 0, z: 0,
    });
  }
  // hintere weiter auseinander legen: die Perspektive zieht sie wieder zur Mitte → füllen trotzdem den Screen
  for (let d of dands) if (!d.big && random() < SPLIT_THREE) d.parts = 3;
  for (let d of dands) if (d.deep) {
    const e = 1 + PERSP_POS * d.dz;
    d.x = 0.5 + (d.x - 0.5) * e; d.y = VP_Y + (d.y - VP_Y) * e;
  }
}
// Tiefe → Grösse und Helligkeit (echte Perspektive: nach hinten immer langsamer kleiner)
function depthScale(z) { return z >= 0 ? DEPTH_NEAR / (1 + DEPTH_K * z) : DEPTH_NEAR * (1 - z * 1.5); }
function depthBright(z) { return z >= 0 ? Math.exp(-FOG * z) : 1; }

// ---------- Vorzeichnen ----------
// Eine Form = viele eurer Striche, die aus einer Mitte strahlen. Jeder Strich hat eine Richtung im
// Raum (auf einer Kugel); daraus folgt, wie hell er im Licht ist und ob er vorne oder hinten liegt.
// Vorgezeichnet werden: H (hintere Hälfte), F (vordere), V (vordere, leicht verschoben → Zucken).
// Ein Teil der langen Haare wird nicht vorgezeichnet, sondern jedes Frame in 3D gerechnet (live).
function bakeForm(nHairs, size, nLive, big) {
  const L = width * STROKE_SIZE * DANDELION_SIZE * size;
  const C = width * CORE_SIZE * DANDELION_SIZE * size;
  const base = BRIGHTNESS / 255;
  const E = { f: [], h: [], v: [], l: [], lv: [] };   // l/lv = die Live-Haare flach (für Formen, die sie nicht rechnen)
  const live = [];
  const SEG = L * 0.25;
  const W = width / 446 * sqrt(size);
  const mk = (x, y, a, vis, sp, b, px, seed) => {
    const e = STROKE_END[sp], len = vis / e, span = STROKE_Y[sp][1] - STROKE_Y[sp][0];
    return [x, y, a, len, sp, random([-1, 1]), b, px / (len * span / CELL_W), seed];
  };
  // ein langes Haar flach (2D) aus mehreren Strichen
  const chain = (ang0, r0, total, curl, wave, ph, b, seed, curlK = 1, lenK = 1) => {
    let segs = constrain(round(total / SEG), 2, 7);
    let out = [], x = cos(ang0) * r0, y = sin(ang0) * r0, a = ang0;
    for (let j = 0; j < segs; j++) {
      let vis = total / segs * lenK * random(0.9, 1.1);
      if (j > 0) a += (curl + wave * sin(ph + j * 1.3)) * curlK;
      let t = j / segs;
      out.push(mk(x, y, a, vis * 1.15, random(LONG_SPRITES), b * 0.9 * (1 - t * 0.55), HAIR_W * W * (1 - t * 0.65), seed));
      x += cos(a) * vis; y += sin(a) * vis;
    }
    return out;
  };
  for (let i = 0; i < nHairs; i++) {
    let z = random(-1, 1), ang = random(TWO_PI);
    let fr = sqrt(1 - z * z);
    let fore = max(fr, 0.12) * 1.25, persp = 1 + z * PERSPECTIVE;
    let lit = shade(fr * cos(ang), fr * sin(ang), z) * strokeVar();
    // Kernschichten ohne Tiefen-Abdunklung (die kommt beim Zeichnen, je nachdem welche Seite gerade vorne ist)
    let b = base * 1.05 * ease(constrain((fr - 0.15) / 0.25, 0, 1)) * lit;
    let bd = b * lerp(DEPTH_DIM, 1.35, (z + 1) / 2) / 1.05;   // mit Tiefe, für die flachen Bilder
    let seed = random(1000);
    if (random() >= LONG_SHARE) {
      // Kern: kurze Striche, dicht um die Mitte, leicht verwirbelt
      let r0 = pow(random(), CORE_POW) * C * fore * persp;
      let a = ang + random(-1, 1) * CORE_SWIRL;
      let sp = floor(random(STROKE_COUNT));
      let e = mk(cos(ang) * r0, sin(ang) * r0, a, L * random(0.07, 0.2) * fore * persp, sp, b * 0.95, CORE_PX * W * random(0.7, 1.2), seed);
      (z < 0 ? E.h : E.f).push(e);
      if (z >= 0) { let e2 = e.slice(); e2[2] += random(-1, 1) * VARIANT * 2; E.v.push(e2); }
      continue;
    }
    // langes Haar
    let r0 = random(0.55, 1.0) * C, total = L * random(0.45, 1.25);
    let curl = random(-1, 1) * CURL, wave = random(0.2, 0.5), ph = random(TWO_PI);
    if (live.length < nLive && z > -0.7 && random() < LIVE_PICK) {
      // lebendiges Haar: Richtung im Raum + Biege-Ebene, wird jedes Frame neu gerechnet
      let tot = total * 1.1, segs = constrain(round(tot / SEG), 2, LIVE_SEGS);
      let dx = fr * cos(ang), dy = fr * sin(ang);
      let qx = -dy, qy = dx, qn = Math.hypot(qx, qy);
      if (qn < 0.05) { qx = 1; qy = 0; qn = 1; }
      live.push({
        d: [dx, dy, z], q: [qx / qn, qy / qn, 0], n: [0, 0, 0], r0,
        segs: Array.from({ length: segs }, () => tot / segs * random(0.9, 1.1)),
        sp: Array.from({ length: segs }, () => random(LONG_SPRITES)),
        fl: random([-1, 1]), curl, wave, ph, w: HAIR_W * W, b: base * 0.9 * strokeVar(), seed,
        freq: random(SWAY_SPEED[0], SWAY_SPEED[1]), amp: SWAY * random(0.6, 1.4), amp2: SWAY * random(0.3, 0.9),
      });
      let h = live[live.length - 1];
      h.n = [h.d[1] * h.q[2] - h.d[2] * h.q[1], h.d[2] * h.q[0] - h.d[0] * h.q[2], h.d[0] * h.q[1] - h.d[1] * h.q[0]];
      E.l.push(...chain(ang, r0 * fore * persp, total * fore * persp, curl, wave, ph, bd, seed));
      E.lv.push(...chain(ang + random(-1, 1) * VARIANT, r0 * fore * persp, total * fore * persp, curl, wave, ph, bd, seed, random(0.6, 1.4), random(0.85, 1.15)));
      continue;
    }
    let ca = chain(ang, r0 * fore * persp, total * fore * persp, curl, wave, ph, b, seed);
    (z < 0 ? E.h : E.f).push(...ca);
    if (z >= 0) E.v.push(...chain(ang + random(-1, 1) * VARIANT, r0 * fore * persp, total * fore * persp, curl, wave, ph, b, seed, random(0.6, 1.4), random(0.85, 1.15)));
  }
  const tipR = (e) => Math.hypot(e[0] + cos(e[2]) * e[3] * STROKE_END[e[4]], e[1] + sin(e[2]) * e[3] * STROKE_END[e[4]]);
  const extOf = (lists) => { let r = 1; for (let l of lists) for (let e of l) r = max(r, tipR(e) + e[3] * 0.1); return r; };
  const ext = extOf([E.f, E.h, E.v, E.l, E.lv]);
  const res = min(1, MAX_STAMP / (2 * (big ? extOf([E.f, E.h]) : ext)));
  const st = { res, ext, live, H: bakeLayer(E.h, res), F: bakeLayer(E.f, res) };
  if (!big) {
    st.V = bakeLayer(E.v, res);
    const hDim = E.h.map(e => { const e2 = e.slice(); e2[6] *= BACK_DIM; return e2; });
    st.ALL = bakeLayer([...hDim, ...E.f, ...E.l], res);    // für hintere Formen und Crowd: alles in einem Bild
    st.ALLB = bakeLayer([...hDim, ...E.v, ...E.lv], res);
    if (DOF) { st.BLUR = blurCopy(st.ALL, BLUR_DEEP, res); st.BOKEH = blurCopy(st.ALL, BLUR_FORE, res); }
  }
  return st;
}

// unscharfe Kopie eines vorgezeichneten Bilds (einmal beim Start). Unscharfes braucht keine volle
// Auflösung → stark verkleinert gespeichert (spart viel Grafikspeicher und Zeit pro Frame).
function blurCopy(ly, px, res) {
  if (!ly) return null;
  const k = Math.min(0.4, 1.5 / px);             // Verkleinerung: je unschärfer, desto kleiner
  const pad = Math.ceil(px * 3 * k);
  const [c, g] = newCanvas(ly.c.width * k + pad * 2, ly.c.height * k + pad * 2);
  g.globalCompositeOperation = 'source-over';
  g.filter = `blur(${(px * k).toFixed(2)}px)`;   // Browser ohne Canvas-Filter zeichnen einfach scharf
  g.drawImage(ly.c, pad, pad, ly.c.width * k, ly.c.height * k);
  g.filter = 'none';
  const [c2, g2] = newCanvas(c.width, c.height);
  g2.globalCompositeOperation = 'source-over';
  g2.drawImage(c, 0, 0);
  return { c: c2, res: res * k, x: ly.x - pad / (res * k), y: ly.y - pad / (res * k) };
}

// Zeichnet eine Liste von Strichen in ein eng zugeschnittenes Bild
function bakeLayer(list, res) {
  if (!list.length) return null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let [x, y, a, len, sp] of list) {
    let l = len * STROKE_END[sp], ex = x + cos(a) * l, ey = y + sin(a) * l, pad = len * 0.1;
    x0 = min(x0, x - pad, ex - pad); x1 = max(x1, x + pad, ex + pad);
    y0 = min(y0, y - pad, ey - pad); y1 = max(y1, y + pad, ey + pad);
  }
  const [c, g] = newCanvas((x1 - x0) * res + 2, (y1 - y0) * res + 2);
  for (let [x, y, a, len, sp, fl, b, th] of list) stroke1(g, res, 1 - x0 * res, 1 - y0 * res, x, y, a, len, sp, fl, b, th);
  return { c, x: x0 - 1 / res, y: y0 - 1 / res };
}

function bakeAll() {
  randomSeed(LAYOUT_SEED + 100);
  for (let i = 0; i < STAMP_POOL; i++) stamps.push(bakeForm(HAIRS, 1, LIVE_SMALL, false));
  for (let d of dands) {
    if (d.big) { d.stamp = bakeForm(HAIRS_BIG, d.size, LIVE_BIG, true); d.scale = 1; }
    else { d.stamp = stamps[floor(random(stamps.length))]; d.scale = d.size; }
    d.rot0 = random(-0.3, 0.3);   // nur leicht gedreht, damit das Licht stimmt
    d.rot = d.rot0;
  }
}

// ---------- Frame ----------
function draw() {
  let t0 = performance.now();
  calls = 0; liveCount = 0;
  DT = min(millis() / 1000 - T, 0.1);
  T = millis() / 1000;
  slowT += DT * lerp(1, CALM_SLOW, calm);
  hairT += DT * (1 + wild * 3) * lerp(1, CALM_SLOW, calm);
  readPerson();
  updateSpace();
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  if (!atlasSrc || !dands.length) return;
  drawEcho();

  let wT = ease(constrain((person.near - CALM_UNTIL) / (WILD_FROM - CALM_UNTIL), 0, 1));
  wild = lerp(wild, wT, 0.03);
  // ganz rechts: die Formen teilen sich
  split = lerp(split, SPLIT ? ease(constrain((person.x - SPLIT_FROM) / (SPLIT_FULL - SPLIT_FROM), 0, 1)) : 0, SPLIT_RATE);
  splitE = ease(split);
  // noch weiter rechts: Explosion (beim Zünden eine Druckwelle)
  const exT = SPLIT ? ease(constrain((person.x - EXPLODE_FROM) / (EXPLODE_FULL - EXPLODE_FROM), 0, 1)) : 0;
  if (exT > 0.5 && explode <= 0.5 && shockT > 1.5) shockT = 0;
  explode = lerp(explode, exT, 0.06);
  explodeE = ease(explode);
  shockT += DT;
  flash *= Math.exp(-6 * DT);
  // Angriff: je näher (und grösser der Bereich), desto heftiger; im Sog vergessen sie die Person
  attack = lerp(attack, ease(constrain((person.near - ATTACK_FROM) / (ATTACK_FULL - ATTACK_FROM), 0, 1)) * (1 - sogE), 0.04);
  updateInvert();
  let cT = ease(constrain((SILENCE_START - person.near) / (SILENCE_START - SILENCE_FULL), 0, 1));
  calm = lerp(calm, cT, 0.015);
  updateSog();

  ctx.globalCompositeOperation = 'lighter';
  const tt = T * DANCE_SPEED;
  level = lerp(BASE_LEVEL, WILD_LEVEL, wild);

  for (let d of dands) {
    // Tiefe: jede Form wandert langsam nach vorn/hinten, manche reisen weit in die Tiefe;
    // im Sog wird alles in die Tiefe gezogen
    let z;
    if (d.fore) z = d.dz + 0.06 * wob(d.drift + 11, slowT * Z_DRIFT_SPEED);
    else {
      z = d.dz + Z_DRIFT * (d.deep ? 1.3 : d.big ? 0.4 : 1) * wob(d.drift + 11, slowT * Z_DRIFT_SPEED);
      if (d.travel) z += Z_TRAVEL * Math.sin(slowT * d.travelV + d.travelPh);
      z = constrain(z, 0, DEEP_Z[1] + 0.1);
      // im Sog kommen die kleinen nach vorn (gut sichtbar) und sinken erst kurz vor der Mitte in die Tiefe
      if (d.big) z += sogE * 0.05 * (1 - z);
      else if (sogE > 0.001) {
        // Trichter: am Rand nah und gross, zur Mitte hin tief hinein; die Kippung schiebt eine Seite nach vorn
        const zf = lerp(d.deep ? 0.35 : SOG_NEAR_Z, d.deep ? 1.5 : SOG_FAR_Z, Math.pow(d.sogU, 1.4)) + d.sogTiltZ;
        z = lerp(z, zf, sogE);
      }
    }
    d.z = z;
    let near = 1 - z;
    // Bewegung: vorne pendeln sie um ihren Platz, hinten treiben sie in einer eigenen Strömung
    let fx, fy;
    if (d.fore) {
      d.flow += DT * FORE_FLOW * d.flowV * lerp(1, CALM_SLOW, calm) * (1 + wild);
      fx = wrapM(d.x + d.flow, 0.45);
      fy = d.y + 0.03 * wob(d.drift + 3, slowT * 0.02);
    } else if (d.deep) {
      d.flow += DT * DEEP_FLOW * d.flowV * lerp(1, CALM_SLOW, calm) * (1 + 2 * wild);
      fx = wrapM(d.x + d.flow + 0.02 * wob(d.drift, slowT * 0.02), 0.5);
      fy = d.y + 0.015 * wob(d.drift + 3, slowT * 0.025);
    } else {
      fx = d.x + 0.012 * wob(d.drift, slowT * 0.03);
      fy = d.y + 0.006 * wob(d.drift + 3, slowT * 0.03);
    }
    // Kamera: zoomt nah etwas hinein; Parallaxe um die Fokus-Ebene
    // Perspektive: je weiter hinten, desto näher am Fluchtpunkt
    let zoom = (1 + ZOOM_NEAR * ease(person.near) * Math.max(0, near)) / (1 + PERSP_POS * Math.max(0, z));
    let bx = 0.5 + (fx - 0.5) * zoom + (person.x - 0.5) * PARALLAX * (Math.min(z, 1.5) - FOCUS_Z) * 2;
    let by = VP_Y + (fy - VP_Y) * zoom;
    if (sogE > 0.001) {
      // grosse und ganz vordere: langsamer Wirbel; kleine: spiralen zur Mitte, hintere gegenläufig
      if (d.big || d.fore) [bx, by] = sogWarp(bx, by, d.big ? 0.4 : 1.2);
      else [bx, by] = sogInfall(d, bx, by);
    } else { d.sogInit = false; d.sogVis = 1; }
    // nah: alles zittert (vorne mehr, hinten weniger, aber auch)
    // nah: jede Form zittert für sich (eigene Stärke, eigenes Tempo, ab und zu ein Stoss) und pulsiert
    d.sh += DT * DANCE_SPEED * d.shakeF * (0.3 + wild);
    d.burst = Math.pow(Math.max(0, wob(d.seed + 90, T * 0.4)), 3) * SHAKE_BURST;
    d.pp += DT * TWO_PI * d.pulseF * (0.4 + 0.6 * wild);
    d.beat = Math.pow(0.5 + 0.5 * Math.sin(d.pp), 4) * wild;   // kurzer, weicher Schlag
    let jit = (d.crowd ? 1.6 : 1) * wild * JITTER * width * d.shakeA * (1 + d.burst) * (0.35 + 0.65 * constrain(near, 0, 1));
    let x = bx * width + jit * wob(d.seed, d.sh * 0.7);
    let y = by * height + jit * wob(d.seed + 50, d.sh * 0.7);
    let breath = d.big ? 1 + calm * BREATH * sin(slowT * 0.4 + d.rs) : 1;
    d.drawScale = d.scale * depthScale(z) * (d.front ? 1 + calm * CALM_GROW : 1) * breath * (1 + PULSE * (d.beat - 0.2 * wild))
      * (1 + sogE * SOG_WAVE * (d.big ? 0.3 : 1) * Math.sin(sogPhase * 3 - (d.sogR || 0) * 9));
    // Drehung im Raum
    let spinK = lerp(YAW_SPEED, YAW_WILD, wild) * lerp(1, CALM_SLOW, calm) * (d.deep ? 0.6 : 1) + sogE * SOG_SPIN;
    d.yaw += DT * d.spin * spinK;
    // mitdrehen mit der Person (vordere etwas mehr als hintere, wie bei echten Körpern)
    let fT = (person.x - 0.5) * YAW_FOLLOW * lerp(YAW_FOLLOW_NEAR, 1, 1 - wild) / (1 + 0.5 * Math.max(0, z));
    d.follow = (d.follow ?? fT) + (fT - (d.follow ?? fT)) * (1 - Math.exp(-DT / YAW_FOLLOW_SMOOTH));
    d.rot = d.rot0 + ROLL * wob(d.rs + 7, slowT * 0.03);
    if (d.tumble) d.pitchT += DT * d.tumbleV * lerp(1, CALM_SLOW, calm) * (1 + wild * 1.5 + sogE);
    if (d.fore) {
      // ganz vorne: nicht weggeschoben (sie schweben zwischen Person und Screen), nur unscharf
      d.cx = x; d.cy = y;
      d.level = lerp(1, 0.5, calm);
      continue;
    }
    if (d.crowd) {
      // die zusätzlichen drängen sich auf die Person (zittrig, jede für sich)
      if (attack > 0.01) {
        const q = personNear(x, y), D = Math.hypot(q[0] - x, q[1] - y);
        const f = attack * CROWD_PULL * Math.exp(-D / (width * 0.5)) * (0.55 + 0.45 * wob(d.seed + 200, T * 0.7));
        x = lerp(x, q[0] + (x - q[0]) * 0.15, f); y = lerp(y, q[1] + (y - q[1]) * 0.15, f);
      }
      d.cx = x; d.cy = y;
      d.level = 1;
      continue;
    }
    // Angriff: zur Person hinrücken, ab und zu ruckartig zustossen; danach zurückgleiten
    let back = Math.exp(-VOID_RETURN * DT);
    d.dx *= back; d.dy *= back;
    if (attack > 0.01) {
      const q = personNear(x, y), vx = q[0] - x, vy = q[1] - y, D = Math.hypot(vx, vy);
      const lunge = 1 + ATTACK_LUNGE * 3 * Math.pow(Math.max(0, wob(d.seed + 300, T * 0.8)), 2);
      const f = attack * ATTACK_PULL * Math.exp(-D / (width * ATTACK_RANGE)) * (d.big ? 0.3 : d.deep ? 0.35 : 1) * lunge;
      const k = 1 - Math.exp(-3 * DT);
      d.dx += (vx * Math.min(f, 0.95) - d.dx) * k; d.dy += (vy * Math.min(f, 0.95) - d.dy) * k;
    }
    // Druckwelle der Explosion: alles wird nach aussen geschleudert
    if (shockT < 0.6) {
      const cx0 = space.x, cy0 = height * 0.55, vx = x - cx0, vy = y - cy0, D = Math.hypot(vx, vy) || 1;
      const ring = Math.exp(-Math.pow((D - shockT * width * 2.2) / (width * 0.25), 2));
      d.dx += vx / D * SHOCK * width * ring * 18 * DT * (d.big ? 0.5 : 1);
      d.dy += vy / D * SHOCK * width * ring * 18 * DT * (d.big ? 0.5 : 1);
    }
    d.cx = x + d.dx; d.cy = y + d.dy;
    d.splitA += DT * d.spin * (0.12 + explodeE * 0.6);
    // Nachbilder im Sog
    if (sogE > 0.05 && !d.big) {
      d.trailT += DT;
      if (d.trailT > SOG_TRAIL_DT) {
        d.trailT = 0;
        d.trail.unshift([d.cx, d.cy, d.drawScale, d.rot]);
        if (d.trail.length > SOG_TRAIL) d.trail.length = SOG_TRAIL;
      }
    } else if (d.trail.length) d.trail.length = 0;
    // Stille: die kleinen sinken nacheinander ins Dunkel, die grossen bleiben
    let silent = d.big ? SILENT_BIG : d.deep ? SILENT_DEEP : SILENT_SMALL;
    let order = ease(constrain(calm * 1.6 - d.fade * 0.6, 0, 1));
    d.level = lerp(lerp(1, silent, order), 1, sogE);   // im Sog sind auch die leisen wieder da
  }

  // die grossen machen einander Platz
  const bigs = dands.filter(d => d.big);
  for (let i = 0; i < bigs.length; i++) for (let j = i + 1; j < bigs.length; j++) {
    let A = bigs[i], B = bigs[j];
    let need = (A.stamp.ext * A.drawScale + B.stamp.ext * B.drawScale) * BIG_GAP;
    let vx = B.cx - A.cx, vy = B.cy - A.cy, D = Math.hypot(vx, vy) || 1;
    if (D < need) {
      let push = (need - D) * 0.5 * (1 - Math.exp(-4 * DT)) / D;
      A.dx -= vx * push; A.dy -= vy * push; B.dx += vx * push; B.dy += vy * push;
    }
  }

  for (let d of dands) {
    let vis = 1;
    if (d.crowd) {
      vis = ease(constrain((wild - d.appear) / 0.4, 0, 1));
      if (vis < 0.01) continue;
    }
    let st = d.stamp, sc = d.drawScale;
    let al = level * d.level * depthBright(d.z) * vis * (d.big ? 1 : SMALL_LEVEL * (1 + SOG_BRIGHT * sogE)) * (1 + PULSE_LIGHT * d.beat) * d.sogVis
      * (1 - echoAmt * 0.75) * (1 - KALEIDO * sogE) * (1 + flash)
      * (d.z < 0 && !d.fore ? lerp(1, 0.5, constrain(-d.z / 0.3, 0, 1)) : 1);   // ganz nahe nicht ausbrennen lassen   // mit Echo/Spiegelung dunkler, damit es nicht ausbrennt
    if (al < 0.01) continue;
    let rot = d.rot + wild * SHAKE * d.shakeA * (1 + d.burst) * wob(d.rs, d.sh * 0.5);
    let m = wild * constrain(0.5 + 0.9 * wob(d.seed + 5, tt * 0.8), 0, 1);
    // Nachbilder im Sog (hinter der Form)
    if (d.trail.length && !d.fore && !d.crowd) echoes(d, st, al);
    // ganz rechts: in 2 oder 3 Teile teilen, die auseinanderwandern
    // ganz rechts: noch mehr Teile, die weit auseinanderfliegen (Explosion)
    const parts = d.fore || d.crowd || splitE < 0.01 ? 1 : d.parts + Math.round(explodeE * EXPLODE_PARTS);
    if (parts === 1) { drawForm(d, st, sc, al, rot, m, vis, tt); continue; }
    const cx0 = d.cx, cy0 = d.cy, yaw0 = d.yaw;
    const scP = sc * lerp(1, parts >= 3 ? SPLIT_SCALE3 : SPLIT_SCALE, splitE) * lerp(1, 0.8, explodeE);
    for (let p = 0; p < parts; p++) {
      const a = d.splitA + p * TWO_PI / parts + (0.3 * splitE + 1.5 * explodeE) * wob(d.seed + p, slowT * 0.1 + explodeE * T * 0.3);
      const dist = splitE * SPLIT_DIST * st.ext * sc * (1 + explodeE * EXPLODE_DIST * (0.6 + 0.8 * ((d.seed * (p + 1)) % 1)));
      d.cx = cx0 + Math.cos(a) * dist; d.cy = cy0 + Math.sin(a) * dist;
      d.yaw = yaw0 + p * 1.9 + explodeE * T * (p % 2 ? 1 : -1);
      noLive = p >= 2;
      drawForm(d, st, scP, al * lerp(1, 0.9, splitE), rot + p * 0.8 * splitE + explodeE * T * 0.7 * (p % 2 ? -1 : 1), m, vis, tt);
    }
    noLive = false;
    d.cx = cx0; d.cy = cy0; d.yaw = yaw0;
  }

  drawAttack();
  updateSeeds();
  drawFireflies();
  drawShock();
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  keepEcho();          // Bild für das Zeit-Echo merken (vor Spiegelung/Invertierung)
  drawKaleido();
  if (inv) {           // invertieren: Schwarz ↔ Weiss
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'difference';
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(PD, 0, 0, PD, 0, 0);
  }
  jsMs = lerp(jsMs, performance.now() - t0, 0.1);
  fpsSmooth = lerp(fpsSmooth, frameRate() || 60, 0.05);
  if (showHud) drawHud();
}

// eine Form zeichnen (Kern in zwei Schichten, Halo, 3D-Haare – oder ein flaches Bild für hinten/Crowd)
function drawForm(d, st, sc, al, rot, m, vis, tt) {
  if (d.front) {
    let pitch = (d.tumble ? d.pitchT : PITCH * wob(d.rs + 2, slowT * 0.05)) + wild * SHAKE * 2 * wob(d.rs + 4, tt * 0.5);
    const M = rotMat(d.yaw + d.follow, pitch, rot);
    // Kern in zwei Schichten. Die eigene «Vorderseite» der Form zeigt in Richtung (M[2], M[5], M[8]):
    // dreht sie sich weg (Überschlag, Drehung), wird die andere Schicht zur vorderen – heller,
    // grösser und mit mehr Parallaxe.
    const facing = M[8], wF = (facing + 1) / 2;
    // ganz vorne (im Sog-Trichter am Rand): unscharf wie vor der Kamera
    if (!d.big && dofOn && st.BOKEH && d.z < -0.02) {
      const bk = constrain(-d.z / 0.25, 0, 1) * 0.7;
      stamp(st.BOKEH, st, d, rot, sc, al * bk);
      al *= 1 - bk * 0.6;
    }
    let k = st.ext * sc * SHELL_PAR;
    let ox = k * (M[2] - facing * (person.x - 0.5) * 2), oy = k * M[5];
    stamp(st.H, st, d, rot, sc * (1 - SHELL_SCALE * facing), al * lerp(1, BACK_DIM, wF), -ox, -oy);
    if (!d.big) halo(d, sc, al);
    if (d.big) m = 0;
    const aF = al * lerp(BACK_DIM, 1, wF), sF = sc * (1 + SHELL_SCALE * facing);
    stamp(st.F, st, d, rot, sF, aF * (1 - m * 0.85), ox, oy);
    if (m > 0.08 && st.V) stamp(st.V, st, d, rot, sF, aF * m, ox, oy);
    if (!noLive) liveHairs(d, M, sc, al, tt);
  } else if (d.fore) {
    stamp(dofOn && st.BOKEH ? st.BOKEH : st.ALL, st, d, rot, sc, level * d.level * FORE_ALPHA);
  } else {
    if (d.deep) halo(d, sc, al * HALO_DEEP);
    let bz = dofOn && d.deep && st.BLUR ? constrain((d.z - 0.55) / 0.5, 0, 1) : 0;   // je weiter hinten, desto unschärfer
    let sc2 = sc * (d.crowd ? lerp(0.7, 1, vis) : 1);
    if (bz < 1) stamp(d.crowd && m > 0.5 ? st.ALLB : st.ALL, st, d, rot, sc2, al * (1 - bz));
    if (bz > 0) stamp(st.BLUR, st, d, rot, sc2, al * bz);
  }
}

// Nachbilder: die Form an ihren letzten Positionen, immer schwächer
function echoes(d, st, al) {
  const ly = st.ALL || st.F;
  for (let i = 0; i < d.trail.length; i++) {
    const t = d.trail[i];
    stamp(ly, st, { cx: t[0], cy: t[1], flip: 1 }, t[3], t[2] * (1 + 0.04 * (i + 1)), al * SOG_ECHO * sogE * (1 - (i + 1) / (d.trail.length + 1)));
  }
}

function stamp(ly, st, d, rot, sc, al, ox = 0, oy = 0) {
  if (!ly || al <= 0.003) return;
  const k = sc * PD, c = Math.cos(rot) * k, s = Math.sin(rot) * k;
  ctx.globalAlpha = Math.min(1, al);
  ctx.setTransform(c, s, -s * d.flip, c * d.flip, (d.cx + ox) * PD, (d.cy + oy) * PD);
  const r = ly.res || st.res;
  ctx.drawImage(ly.c, ly.x, ly.y, ly.c.width / r, ly.c.height / r);
  calls++;
}

// Halo: schwach leuchtender Punkt mit weichem Hof in der Mitte der kleinen Formen
function halo(d, sc, al) {
  if (!HALO || al < 0.01) return;
  const p = 0.85 + 0.15 * Math.sin(T * HALO_PULSE * (1 + wild * 4) + d.rs);
  const r = d.stamp.ext * sc * HALO_SIZE;
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalAlpha = Math.min(1, HALO_ALPHA * al * p);
  ctx.drawImage(haloImg, d.cx - r, d.cy - r, r * 2, r * 2);
  const r2 = width * HALO_DOT_SIZE * Math.sqrt(sc) * (0.9 + 0.2 * p);
  ctx.globalAlpha = Math.min(1, HALO_DOT * al * p);
  ctx.drawImage(glow, d.cx - r2, d.cy - r2, r2 * 2, r2 * 2);
  calls += 2;
}

// Lebendige Haare: jedes Frame in 3D gedreht, beleuchtet und projiziert. Jedes schwingt für sich
// (eigenes Tempo, Welle vom Ansatz zur Spitze), nah schlagen sie aus, im Sog legen sie sich in die
// Strömung, und am Schatten biegen sie sich um ihn herum.
function liveHairs(d, M, sc, al, tt) {
  const st = d.stamp;
  if (!st.live.length) return;
  const ext = st.ext, swayK = 1 + wild * SWAY_WILD;
  let leanA = 0, leanK = 0;
  if (sogE > 0.01) {
    const v = sogVel(d.cx, d.cy, 1);
    if (v[0] || v[1]) { leanA = Math.atan2(-v[1], -v[0]); leanK = sogE * SOG_LEAN; }
  }
  if (attack > 0.01) {   // nach der Person greifen
    const q = personNear(d.cx, d.cy), D = Math.hypot(q[0] - d.cx, q[1] - d.cy);
    const k = attack * ATTACK_LEAN * Math.exp(-D / (width * 0.4));
    if (k > leanK) { leanA = Math.atan2(q[1] - d.cy, q[0] - d.cx); leanK = k; }
  }
  const lenK = 1 + sogE * SOG_STRETCH, twist = sogE * SOG_TWIST + explodeE * 0.2;
  for (const h of st.live) {
    const s = h.seed + d.seed;                 // gleiche Vorlage, aber jede Form schwingt anders
    const [dx, dy, dz] = rot3(M, h.d), [qx, qy, qz] = rot3(M, h.q), [nx, ny, nz] = rot3(M, h.n);
    const fr = Math.sqrt(Math.max(0, 1 - dz * dz));
    let b = h.b * shade(dx, dy, dz) * lerp(DEPTH_DIM, 1.3, (dz + 1) / 2) * (0.3 + 0.7 * ease(constrain((fr - 0.1) / 0.3, 0, 1)));
    b *= al * (1 + wild * 0.5 * wob(s + 19, tt * 1.7));
    if (b < 0.01) continue;
    const ts = hairT * h.freq;
    let x = dx * h.r0, y = dy * h.r0, z = dz * h.r0;
    let pf = 1 + z / ext * PERSPECTIVE;
    let px = d.cx + x * sc * pf, py = d.cy + y * sc * pf;
    const n = h.segs.length;
    const phi = h.amp2 * swayK * wob(s + 31, ts);   // schwingt auch aus der Ebene heraus (3D)
    let theta = 0;
    let tw = wild > 0.05 ? wild * TWITCH * Math.pow(Math.max(0, wob(s + 77, tt * 0.6)), 6) * 6 * (s % 2 < 1 ? 1 : -1) : 0;
    liveCount++;
    for (let j = 0; j < n; j++) {
      const t = j / n;
      if (j > 0) theta += h.curl + h.wave * Math.sin(h.ph + j * 1.3);
      theta += h.amp * swayK * wob(s, ts - j * 0.35) * (j + 1) / n + tw * (j === 0 ? 1 : 0.4) + twist * (j + 1) * (s % 2 < 1 ? 1 : -1);
      const c = Math.cos(theta), sn = Math.sin(theta);
      let ux = c * dx + sn * qx + phi * nx, uy = c * dy + sn * qy + phi * ny, uz = c * dz + sn * qz + phi * nz;
      const ul = Math.hypot(ux, uy, uz) || 1;
      const len = h.segs[j] * (lenK > 1 ? lenK * (0.7 + 0.3 * wob(s + 400, ts * 2 + j)) : 1);
      const x2 = x + ux / ul * len, y2 = y + uy / ul * len, z2 = z + uz / ul * len;
      const pf2 = 1 + z2 / ext * PERSPECTIVE;
      let sx = (x2 * pf2 - x * pf) * sc, sy = (y2 * pf2 - y * pf) * sc;
      if (leanK > 0) {   // in die Strömung legen (zur Spitze hin mehr)
        let a0 = Math.atan2(sy, sx), dA = Math.atan2(Math.sin(leanA - a0), Math.cos(leanA - a0));
        let a1 = a0 + dA * leanK * (j + 1) / n, L2 = Math.hypot(sx, sy);
        sx = Math.cos(a1) * L2; sy = Math.sin(a1) * L2;
      }
      let ex = px + sx, ey = py + sy;
      const vx = ex - px, vy = ey - py;
      strokeVis(ctx, PD, 0, 0, px, py, Math.atan2(vy, vx), Math.hypot(vx, vy) * 1.12, h.sp[j], h.fl,
        b * (1 - t * 0.55), h.w * (1 - t * 0.65) * sc * (pf + pf2) / 2);
      px = ex; py = ey; x = x2; y = y2; z = z2; pf = pf2;
    }
  }
}

// ---------- Sog ----------
function updateSog() {
  const still = stillFor / 1000 > SOG_AFTER && person.near >= SOG_MIN_NEAR;
  const target = SOG && (still || sogForce) ? 1 : 0;
  sog += (target - sog) * (1 - Math.exp(-DT / (target > sog ? SOG_IN : SOG_OUT)));
  sogE = ease(constrain(sog, 0, 1));
  sogPhase = sogE < 0.002 ? 0 : sogPhase + DT * sogE;
  sogRev = Math.sin(sogPhase * SOG_REVERSE + 1.3);   // bremst, kehrt um, dreht wieder an
  sogSpin = sogE < 0.002 ? 0 : sogSpin + DT * sogE * sogRev;
  sogC.x = 0.5 + SOG_WANDER * Math.sin(sogPhase * 0.31);
  sogC.y = SOG_CENTER_Y + SOG_WANDER * 0.6 * Math.sin(sogPhase * 0.23 + 1);
}
// Position (Anteil Breite/Höhe) im Wirbel: innen dreht es schneller als aussen → Spirale.
// Gerechnet in Bildanteilen (nicht in Pixeln) → der Wirbel ist so hoch wie der Screen und
// füllt ihn ganz, statt alles nach links/rechts hinauszuschleudern.
// k: vorne 1, hinten kleiner (die Ebenen drehen verschieden schnell).
// Kleine Formen im Sog: jede kreist auf einer Spirale langsam nach innen, sinkt dabei in die Tiefe,
// verschwindet in der Mitte und taucht am Rand wieder auf. Start genau dort, wo die Form gerade ist.
function sogInfall(d, bx, by) {
  // Spirale als Ellipse, die genau in den Screen passt (Mitte → Rand = 0 → 1)
  const ex = Math.min(sogC.x, 1 - sogC.x), eyU = sogC.y, eyD = 1 - sogC.y;
  const vx = (bx - sogC.x) / ex, vy = (by - sogC.y) / (by < sogC.y ? eyU : eyD);
  if (!d.sogInit) {
    d.sogInit = true; d.sogWrap = false;
    d.sogAng = Math.atan2(vy, vx);
    d.sogU = constrain(1 - Math.pow(Math.hypot(vx, vy) / SOG_R, 2), 0, 0.9);
  }
  const dir = d.deep ? -SOG_COUNTER : 1;
  d.sogU += DT * SOG_INFALL * sogE * (d.deep ? 0.6 : 1) * (0.7 + 0.6 * (d.seed % 1));
  if (d.sogU >= 1) { d.sogU -= 1; d.sogWrap = true; d.sogAng = random(TWO_PI); d.trail.length = 0; }
  const R = SOG_R * Math.sqrt(1 - d.sogU);        // sqrt → gleichmässig über die Fläche verteilt
  d.sogAng += DT * sogE * dir * sogRev * SOG_SWIRL * 0.8 / (0.12 + R * 0.5);
  d.sogR = R;
  // in der Mitte ausblenden, am Rand nach dem Wiederauftauchen einblenden
  const fade = Math.min(1, (1 - d.sogU) / 0.15) * (d.sogWrap ? Math.min(1, d.sogU / 0.08) : 1);
  d.sogVis = lerp(1, fade, sogE);
  const wob2 = 1 + 0.06 * Math.sin(sogPhase * 0.8 + d.rs);   // Spirale atmet leicht
  // Trichter-Scheibe im Raum kippen (um eine langsam drehende Achse) → eine Seite kommt nach vorn
  let ux = Math.cos(d.sogAng) * R * wob2, uy = Math.sin(d.sogAng) * R * wob2;
  const psi = sogPhase * SOG_PRECESS, phi = SOG_TILT * Math.sin(sogPhase * 0.21);
  const cp = Math.cos(psi), sp = Math.sin(psi);
  let ax = ux * cp + uy * sp, ay = -ux * sp + uy * cp;
  d.sogTiltZ = -ay * Math.sin(phi) * SOG_TILT_Z * sogE;
  ay *= Math.cos(phi);
  ux = ax * cp - ay * sp; uy = ax * sp + ay * cp;
  const tx = sogC.x + ux * ex, ty = sogC.y + uy * (uy < 0 ? eyU : eyD);
  return [lerp(bx, tx, sogE), lerp(by, ty, sogE)];
}
function sogWarp(bx, by, k) {
  const vx = bx - sogC.x, vy = by - sogC.y, r = Math.hypot(vx, vy);
  const a = sogSpin * SOG_SWIRL * k / (0.12 + r);
  const pull = 1 - SOG_PULL * k * (0.85 + 0.15 * Math.sin(sogPhase * 0.7));
  const c = Math.cos(a), s = Math.sin(a);
  const wx = (vx * c - vy * s) * pull, wy = (vx * s + vy * c) * pull;
  return [lerp(bx, sogC.x + wx, sogE), lerp(by, sogC.y + wy, sogE)];
}
// Geschwindigkeit (Pixel/s) im Wirbel – für Glühpunkte und gelöste Haare
function sogVel(x, y, k = 1) {
  if (sogE < 0.001) return [0, 0];
  const vx = x / width - sogC.x, vy = y / height - sogC.y, r = Math.hypot(vx, vy) || 1e-3;
  const w = SOG_SWIRL * k * sogRev / (0.12 + r);
  const inflow = SOG_INFLOW * Math.abs(k);
  return [(-vy * w - vx / r * inflow) * sogE * width, (vx * w - vy / r * inflow) * sogE * height];
}

// ---------- Loslassen ----------
function updateSeeds() {
  seedAcc += (SEED_RATE * calm + SOG_SEEDS * sogE) * DT;
  const src = dands.filter(d => d.front && d.level > 0.3);
  while (seedAcc >= 1 && seeds.length < SEEDS && src.length) {
    seedAcc -= 1;
    const bigs = src.filter(q => q.big);
    let d = bigs.length && random() < 0.6 ? random(bigs) : random(src);
    let a = random(TWO_PI), r = d.stamp.ext * d.drawScale * random(0.45, 0.8);
    seeds.push({
      x: d.cx + cos(a) * r, y: d.cy + sin(a) * r, a, ang: a + random(-0.3, 0.3),
      vis: width * random(0.03, 0.06) * (d.big ? 1.2 : 0.9), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: random(-0.5, 0.5), px: width / 446 * random(1.6, 2.4),
      life: random(SEED_LIFE[0], SEED_LIFE[1]), age: 0, z: random(),
      seed: random(1000), b: random(0.5, 0.9), spin: random(-0.15, 0.15),
    });
  }
  if (seedAcc > 1) seedAcc = 1;
  swarmAcc += SWARM_RATE * wild * wild * DT;
  while (swarmAcc >= 1 && seeds.filter(q => q.fast).length < SWARM_MAX) {
    swarmAcc -= 1;
    let a = random(TWO_PI);
    seeds.push({
      fast: true, x: random(width), y: random(height), a, ang: a,
      vis: width * random(0.04, 0.09), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: 0, px: width / 446 * random(1.4, 2.2),
      life: random(1.5, 3.5), age: 0, seed: random(1000), b: random(0.4, 0.9), spin: 0,
    });
  }
  if (swarmAcc > 1) swarmAcc = 1;
  // Explosion: Haar-Splitter fliegen radial aus den Formen
  shardAcc += EXPLODE_SHARDS * explodeE * DT + (shockT < 0.05 ? 40 : 0);
  const fr = dands.filter(d => d.front);
  while (shardAcc >= 1 && seeds.length < SEEDS + SWARM_MAX + 80 && fr.length) {
    shardAcc -= 1;
    const d = random(fr), a = random(TWO_PI), r = d.stamp.ext * d.drawScale * random(0.1, 0.4);
    seeds.push({
      fast: true, shard: true, x: d.cx + cos(a) * r, y: d.cy + sin(a) * r, a, ang: a, speed: width * random(0.3, 0.9),
      vis: width * random(0.03, 0.08), sp: random(LONG_SPRITES), sp2: random(LONG_SPRITES),
      fl: random([-1, 1]), bend: 0, px: width / 446 * random(1.4, 2.4),
      life: random(0.6, 1.6), age: 0, seed: random(1000), b: random(0.5, 1), spin: 0,
    });
  }
  if (shardAcc > 1) shardAcc = 1;
  const v = lerp(SEED_SPEED, SEED_SPEED * 25, wild) * width;
  for (let i = seeds.length - 1; i >= 0; i--) {
    let s = seeds[i];
    if (s.fast) {
      s.age += DT;
      if (s.age > s.life || (wild < 0.05 && !s.shard)) { seeds.splice(i, 1); continue; }
      s.a += wob(s.seed, T * 1.5) * (s.shard ? 1 : 4) * DT;
      let sp = (s.shard ? s.speed : SWARM_SPEED * width) * (0.6 + 0.4 * wob(s.seed + 2, T));
      let sv = sogVel(s.x, s.y);
      s.x += cos(s.a) * sp * DT + sv[0] * DT; s.y += sin(s.a) * sp * DT + sv[1] * DT;
      let env = min(1, s.age / (s.shard ? 0.05 : 0.3)) * min(1, (s.life - s.age) / 0.6) * (s.shard ? 1 : wild);
      strokeVis(ctx, PD, 0, 0, s.x, s.y, s.a + PI, s.vis, s.sp, s.fl, env * s.b * BRIGHTNESS / 255 * 1.5, s.px);
      if (s.x < -width * 0.2 || s.x > width * 1.2 || s.y < -height * 0.1 || s.y > height * 1.1) seeds.splice(i, 1);
      continue;
    }
    s.age += DT * (1 + wild * 6);
    if (s.age > s.life) { seeds.splice(i, 1); continue; }
    let dir = s.a + wob(s.seed, T * 0.15) * 0.8 + wild * wob(s.seed + 3, T * 2) * 3;
    let vx = cos(dir), vy = sin(dir) * (1 - SEED_RISE) - SEED_RISE;
    let sv = sogVel(s.x, s.y, lerp(1, 0.5, s.z));
    s.x += vx * v * DT * (1 - sogE * 0.7) + sv[0] * DT; s.y += vy * v * DT * (1 - sogE * 0.7) + sv[1] * DT;
    s.ang += s.spin * DT + wild * 0.2 * wob(s.seed + 9, T * 3);
    if (sogE > 0.01 && (sv[0] || sv[1])) {   // im Sog: in Strömungsrichtung ausrichten
      let ta = Math.atan2(-sv[1], -sv[0]), dA = Math.atan2(Math.sin(ta - s.ang), Math.cos(ta - s.ang));
      s.ang += dA * min(1, 2 * DT) * sogE;
    }
    let env = min(1, s.age / 2) * min(1, (s.life - s.age) / 5);
    let al = env * s.b * lerp(0.9, 0.5, wild);
    let A = al * BRIGHTNESS / 255 * 1.6, h = s.vis / 2;
    let a2 = s.ang + s.bend * (1 + 0.3 * wob(s.seed + 5, T * 0.3));
    strokeVis(ctx, PD, 0, 0, s.x, s.y, s.ang, h * 1.1, s.sp, s.fl, A, s.px);
    strokeVis(ctx, PD, 0, 0, s.x + cos(s.ang) * h, s.y + sin(s.ang) * h, a2, h * 1.1, s.sp2, s.fl, A * 0.8, s.px * 0.6);
    if (SEED_GLOW > 0) {
      let g = width * 0.006;
      ctx.setTransform(PD, 0, 0, PD, 0, 0);
      ctx.globalAlpha = Math.min(1, al * SEED_GLOW);
      ctx.drawImage(glow, s.x - g, s.y - g, g * 2, g * 2);
      calls++;
    }
    if (s.y < -height * 0.05 || s.x < -width * 0.1 || s.x > width * 1.1) seeds.splice(i, 1);
  }
}

// ---------- Glühpunkte ----------
function makeGlows() {
  let [c, g] = newCanvas(32, 32);
  g.globalCompositeOperation = 'source-over';
  let gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.2, 'rgba(255,255,255,0.75)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.15)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  glow = c;
  // weicher, breiter Hof für die Halos
  [c, g] = newCanvas(96, 96);
  g.globalCompositeOperation = 'source-over';
  gr = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (let i = 0; i <= 10; i++) {
    let t = i / 10;
    gr.addColorStop(t, `rgba(255,255,255,${(Math.exp(-t * t * 5) * (1 - t)).toFixed(3)})`);
  }
  g.fillStyle = gr; g.fillRect(0, 0, 96, 96);
  haloImg = c;
  for (let i = 0; i < FIREFLIES; i++) flies.push({
    x: random(), y: random(), z: random(), seed: random(1000), v: random(0.5, 1.4),
    size: random(0.6, 1.4), dim: random(0.5, 1),
    rate: random(FF_BLINK[0], FF_BLINK[1]), ph: random(TWO_PI), t: 0, hist: [],
  });
}

function drawFireflies() {
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  let speed = lerp(FF_SPEED, FF_SPEED_NEAR, wild);
  let silent = lerp(1, FF_SILENT, calm);
  for (let f of flies) {
    f.t += DT * lerp(0.04, 0.9, wild);
    let ang = noise(f.seed, f.t) * TWO_PI * 2;
    let dk = lerp(1.2, 0.5, f.z);   // hintere bewegen sich langsamer
    f.x += cos(ang) * speed * f.v * DT * dk;
    f.y += sin(ang) * speed * f.v * DT * width / height * dk;
    let sv = sogVel(f.x * width, f.y * height, f.z > 0.6 ? -SOG_COUNTER * 0.7 : 1);
    f.x += sv[0] * DT / width; f.y += sv[1] * DT / height;
    if (f.x < -0.02) f.x += 1.04; if (f.x > 1.02) f.x -= 1.04;
    if (f.y < -0.02) f.y += 1.04; if (f.y > 1.02) f.y -= 1.04;
    let par = (person.x - 0.5) * PARALLAX * (f.z - FOCUS_Z) * 2 * width;
    if (attack > 0.01) {   // die Glühpunkte schwärmen um die Person
      const q = personPoint(wob(f.seed + 7, T * 0.3) * 1.2, 0.2 + 0.8 * (0.5 + 0.5 * wob(f.seed + 8, T * 0.3)));
      f.x += (q[0] / width - f.x) * attack * 1.2 * DT; f.y += (q[1] / height - f.y) * attack * 1.2 * DT;
    }
    let pp = [f.x * width + par, f.y * height];
    f.ph += DT * f.rate * lerp(1, 4, wild);
    let tw = 0.5 + 0.5 * sin(f.ph); tw *= tw;
    let s = FF_SIZE * (width / 1000) * f.size * (0.8 + 0.4 * tw) * 2.5 * lerp(1.35, 0.5, f.z);
    let a = FF_BRIGHT * f.dim * (0.2 + 0.8 * tw) * silent * lerp(1, 0.35, f.z);
    let fx = pp[0], fy = pp[1];
    f.hist.unshift([fx, fy]);
    if (f.hist.length > FF_TRAIL + 1) f.hist.length = FF_TRAIL + 1;
    for (let k = f.hist.length - 1; k >= 0; k--) {
      let [hx, hy] = f.hist[k];
      if (k > 0 && (wild < 0.1 || Math.abs(hx - fx) > width * 0.2)) continue;
      ctx.globalAlpha = a * (k === 0 ? 1 : wild * 0.5 * (1 - k / (FF_TRAIL + 1)));
      ctx.drawImage(glow, hx - s, hy - s, s * 2, s * 2);
      calls++;
    }
  }
}

// ---------- Bereich der Person ----------
// Die Silhouette (Schultern/Kopf) wird weiter berechnet, aber nicht mehr als Schatten gezeichnet:
// sie ist das Ziel, auf das sich die Formen stürzen.
const space = { x: 0, rx: 1, ry: 1 };
let voidX = 0.5;
function updateSpace() {
  voidX = lerp(voidX, person.x, VOID_SMOOTH);
  let n = ease(person.near);
  let breath = 1 + (noise(7.7, T * 0.1) - 0.5) * 0.05;
  space.x = voidX * width;
  space.rx = max(1, width * lerp(VOID_WIDTH_FAR, VOID_WIDTH_NEAR, n) / 2 * breath);
  space.ry = max(1, height * lerp(VOID_HEIGHT_FAR, VOID_HEIGHT_NEAR, n) * breath);
}
// Punkt in der Silhouette: u = −1…1 (links…rechts), v = 0…1 (Boden…Kopf)
function personPoint(u, v) {
  v = constrain(v, 0, 1);
  const um = Math.pow(Math.max(0, 1 - Math.pow(v, VOID_SHAPE)), 1 / VOID_SHAPE);
  return [space.x + constrain(u, -1, 1) * um * space.rx, height - v * space.ry];
}
// ungefähr nächster Punkt der Silhouette zu (x, y)
function personNear(x, y) {
  const v = constrain((height - y) / space.ry, 0, 0.97);
  return personPoint((x - space.x) / (space.rx * Math.pow(Math.max(1e-3, 1 - Math.pow(v, VOID_SHAPE)), 1 / VOID_SHAPE)), v);
}

// ---------- Angriff ----------
function makeAttackers() {
  for (let i = 0; i < ATTACKERS; i++) attackers.push({
    x: random(width), y: random(-0.2, 0.3) * height, vx: 0, vy: 0, st: random(stamps), sz: random(ATTACK_SIZE[0], ATTACK_SIZE[1]),
    mode: 0, t: 0, hold: 0.5, tu: random(-1, 1), tv: random(0.05, 1), seed: random(1000), a: 0, rot: random(TWO_PI),
  });
}
function drawAttack() {
  ctx.globalCompositeOperation = 'lighter';
  // der Bereich der Person glimmt pulsierend
  if (attack > 0.01 && ATTACK_GLOW > 0) {
    const g = 0.7 + 0.3 * Math.sin(T * 5 + Math.sin(T * 1.7) * 2);
    const r = Math.max(space.rx, space.ry * 0.5) * 1.6;
    ctx.setTransform(PD, 0, 0, PD, 0, 0);
    ctx.globalAlpha = Math.min(1, attack * ATTACK_GLOW * g);
    ctx.drawImage(haloImg, space.x - r, height - space.ry * 0.55 - r, r * 2, r * 2);
    calls++;
  }
  const n = Math.max(0, (attack - 0.08) / 0.92) * ATTACKERS;   // erst ab einem spürbaren Angriff – sonst flitzen weit weg einzelne herum
  const cy = height - space.ry * 0.5;
  for (let i = 0; i < attackers.length; i++) {
    const A = attackers[i], on = i < n;
    A.a = lerp(A.a, on ? 1 : 0, on ? 0.04 : 0.08);
    if (!on && A.a < 0.02) {   // in Ruhe: ausserhalb warten, damit sie beim nächsten Mal von aussen kommen
      const a = random(TWO_PI); A.x = space.x + cos(a) * width; A.y = cy + sin(a) * height * 0.6; A.vx = A.vy = 0; A.mode = 0; A.t = 0;
      continue;
    }
    A.t += DT;
    const sp = ATTACK_SPEED * width * (0.6 + 0.8 * wild) * (0.7 + 0.6 * (A.seed % 1));
    if (A.mode === 0 && on) {          // zustossen
      const [tx, ty] = personPoint(A.tu, A.tv), dx = tx - A.x, dy = ty - A.y, D = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, 5 * DT);
      A.vx += (dx / D * sp - A.vx) * k; A.vy += (dy / D * sp - A.vy) * k;
      if (D < width * 0.03 || A.t > 2.5) {   // Treffer → abprallen
        if (SPARK > 0 && sparks.length < 60) sparks.push({ x: A.x, y: A.y, t: 0, s: random(0.6, 1.3) });
        const a = Math.atan2(A.y - cy, A.x - space.x) + random(-0.9, 0.9);
        A.vx = cos(a) * sp * 0.9; A.vy = sin(a) * sp * 0.9;
        A.mode = 1; A.t = 0; A.hold = random(0.25, 0.9);
      }
    } else {                           // zurückweichen, dann neu ansetzen
      const k = Math.exp(-2.2 * DT); A.vx *= k; A.vy *= k;
      if (A.t > A.hold) { A.mode = 0; A.t = 0; A.tu = random(-1, 1); A.tv = random(0.05, 1); }
    }
    const j = width * 0.004 * (1 + wild * 2);
    A.x += A.vx * DT + j * wob(A.seed, T * 9); A.y += A.vy * DT + j * wob(A.seed + 4, T * 9);
    const speed = Math.hypot(A.vx, A.vy), ang = Math.atan2(A.vy, A.vx);
    A.rot += DT * (2 + speed / width * 6) * (A.seed % 2 < 1 ? 1 : -1);
    const al = A.a * level * SMALL_LEVEL * (0.8 + 0.4 * (A.mode === 0 ? 1 : 0)) * (1 - echoAmt * 0.75);
    // Bewegungsspur hinter dem Angreifer
    const tl = Math.min(width * 0.12, speed * 0.07);
    if (tl > 4) {
      strokeVis(ctx, PD, 0, 0, A.x, A.y, ang + PI, tl, LONG_SPRITES[i % LONG_SPRITES.length], 1, al * 0.5 * BRIGHTNESS / 255 * 1.5, width / 446 * 2);
    }
    const st = A.st;
    stamp(st.ALL, st, { cx: A.x, cy: A.y, flip: 1 }, A.rot, A.sz * (1 + 0.25 * Math.sin(T * 8 + A.seed)), al);
    halo({ cx: A.x, cy: A.y, rs: A.seed, stamp: st }, A.sz, al * 0.4);
  }
  // Treffer-Funken
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  for (let i = sparks.length - 1; i >= 0; i--) {
    const S = sparks[i]; S.t += DT;
    if (S.t > 0.35) { sparks.splice(i, 1); continue; }
    const r = width * 0.035 * S.s * (0.4 + S.t * 3);
    ctx.globalAlpha = Math.min(1, SPARK * (1 - S.t / 0.35));
    ctx.drawImage(glow, S.x - r, S.y - r, r * 2, r * 2);
    calls++;
  }
}

// ---------- Explosion: Druckwelle ----------
function drawShock() {
  if (shockT === 0) flash = 0.8;
  if (shockT > 0.7) return;
  const t = shockT / 0.7, r = shockT * width * 2.2;
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = '#fff';
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = (1 - t) * 0.25 / (i + 1);
    ctx.lineWidth = width * (0.01 + i * 0.02) * (1 - t * 0.5);
    ctx.beginPath(); ctx.arc(space.x, height * 0.55, r, 0, TWO_PI); ctx.stroke();
  }
}

// ---------- Invertieren / Flackern ----------
function updateInvert() {
  const p = invOn ? ease(constrain((person.near - INVERT_FROM) / (1 - INVERT_FROM), 0, 1)) * (1 - sogE) : 0;
  invAmt = lerp(invAmt, p, 0.05);
  if (invAmt < 0.02) { inv = false; return; }
  if (T >= invNext) {                  // nie schneller als FLICKER_MIN wechseln
    const want = random() < invAmt * INVERT_MAX;
    if (want !== inv) inv = want;
    invNext = T + random(FLICKER_MIN, FLICKER_MIN * (3.5 - 2.5 * invAmt));
  }
}

// ---------- Zeit-Echo ----------
function echoTarget() {
  return ECHO ? Math.max(wild * ECHO_WILD * (1 - calm), sogE * ECHO_SOG, explodeE * ECHO_EXPLODE) : 0;
}
// das letzte Bild, leicht gezoomt/gedreht, als Nachhall unter das neue legen
function drawEcho() {
  echoAmt = lerp(echoAmt, echoTarget(), 0.05);
  if (echoAmt < 0.01 || !fbValid) return;
  const f = DT * 60;
  const zoom = 1 + (ECHO_ZOOM * (1 - sogE) + ECHO_ZOOM_SOG * sogE + explodeE * 0.01) * f;
  const rot = (ECHO_ROT_SOG * sogE * sogRev + wild * 0.004 * wob(3, T * 0.5)) * f;
  const cx = (sogE > 0.5 ? sogC.x * width : space.x) * PD, cy = (sogE > 0.5 ? sogC.y * height : height - space.ry * 0.5) * PD;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = Math.pow(echoAmt, f);   // pro 1/60 s bleibt echoAmt übrig
  ctx.drawImage(fb, 0, 0);
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalAlpha = 1;
  calls++;
}
function keepEcho() {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  if (echoTarget() < 0.005 && echoAmt < 0.01) { fbValid = false; return; }
  if (!fb || fb.width !== W || fb.height !== H) { fb = document.createElement('canvas'); fb.width = W; fb.height = H; fbg = fb.getContext('2d'); }
  fbg.globalCompositeOperation = 'copy';
  fbg.drawImage(ctx.canvas, 0, 0);
  fbValid = true;
}
// Spiegelraum (im Sog): das Bild zweimal gedreht – einmal gespiegelt – darüberlegen → Kaleidoskop
function drawKaleido() {
  const k = KALEIDO * sogE * (0.6 + 0.4 * Math.sin(sogPhase * 0.3));
  if (k < 0.01 || !fbValid) return;
  const cx = sogC.x * width * PD, cy = sogC.y * height * PD;
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = k;
  for (let i = 1; i <= 2; i++) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.translate(cx, cy); ctx.rotate(i * TWO_PI / 3 + sogSpin * 0.2 * (i === 1 ? 1 : -1));
    if (i === 2) ctx.scale(-1, 1);
    ctx.translate(-cx, -cy);
    ctx.drawImage(fb, 0, 0);
    calls++;
  }
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- Person ----------
function readPerson() {
  let px = poster.position.x, py = poster.position.y;
  if (abs(px - prevX) > STILL_PX || abs(py - prevY) > STILL_PX) lastMove = millis();
  prevX = px; prevY = py;
  stillFor = millis() - lastMove;   // steuert den Sog
  let camX = MIRROR_X ? 1 - poster.posNormal.x : poster.posNormal.x;
  person.x = lerp(person.x, camX, SMOOTHING);
  person.near = lerp(person.near, constrain(map(poster.posNormal.y, 0.15, 0.9, 0, 1), 0, 1), SMOOTHING * 0.7);
}

// ---------- Messwerte ----------
function browserName() {
  const u = navigator.userAgent;
  return /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'anderer';
}
function drawHud() {
  ctx.setTransform(PD, 0, 0, PD, 0, 0);
  const lines = [
    `${fpsSmooth.toFixed(0)} fps   ${calls} drawImage   ${jsMs.toFixed(1)} ms Code/Frame   ${liveCount} 3D-Haare   (p = Auflösung)`,
    `Canvas ${width}×${height}  pixelDensity ${PD}  (Bildschirm ${displayDensity()})  ${browserName()}  Start ${bakeMs.toFixed(0)} ms`,
    `nah ${person.near.toFixed(2)}  unruhe ${wild.toFixed(2)}  stille ${calm.toFixed(2)}  sog ${sog.toFixed(2)}${sogForce ? ' (g)' : ''}  unschärfe ${dofOn ? 'an' : 'aus'} (b)  still ${(stillFor / 1000).toFixed(0)} s`,
    `angriff ${attack.toFixed(2)}  teilen ${splitE.toFixed(2)}  explosion ${explodeE.toFixed(2)}  invert ${invAmt.toFixed(2)}${invOn ? '' : ' aus'} (i)  echo ${echoAmt.toFixed(2)}  Haare frei ${seeds.length}  Person ${(space.ry / height * SCREEN_H_M + SCREEN_BOTTOM_M).toFixed(2)} m`,
  ];
  const fs = max(11, width / 70), top = 40;
  ctx.font = `${fs}px monospace`;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(0, top, width, fs * 1.35 * lines.length + 8);
  ctx.fillStyle = '#ff5050';
  lines.forEach((l, i) => ctx.fillText(l, 8, top + fs * 1.3 * (i + 1)));
  ctx.strokeStyle = 'rgba(255,0,0,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) {
    let t = i / 60 * PI, c = cos(t), s2 = sin(t);
    let x = space.x + Math.sign(c) * pow(abs(c), 2 / VOID_SHAPE) * space.rx, y = height - pow(s2, 2 / VOID_SHAPE) * space.ry;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke();
}

function keyPressed() {
  if (key === 'd') showHud = !showHud;
  if (key === 'p') {
    const steps = [1, 0.75, 0.5];
    pixelDensity(steps[(steps.indexOf(PD) + 1) % steps.length]);
    PD = pixelDensity(); ctx = drawingContext;
  }
  if (key === 's') saveCanvas('swarm-to-silence', 'png');
  if (key === 'g') sogForce = !sogForce;
  if (key === 'b') dofOn = !dofOn;
  if (key === 'i') invOn = !invOn;
}