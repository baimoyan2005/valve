/* Two-wire piece silhouettes drawn in a 240×120 box. Each drawing is an exploded view of
   the whole object with the one part solid; everything else stays a faint outline. */
window.VALVE_DRAW = (function () {
  var HEAD = "<svg viewBox='0 0 240 120' preserveAspectRatio='xMidYMid meet' role='img' aria-hidden='true'>";
  var OUTLINE = "fill='none' stroke='currentColor' stroke-opacity='.22' stroke-width='1.6' stroke-linejoin='round'";
  var SOLID = "fill='currentColor' fill-opacity='.17' stroke='currentColor' stroke-width='2.3' stroke-linejoin='round' stroke-linecap='round'";
  var END = "</svg>";
  function hint(extra) {
    return "<g " + OUTLINE + ">" + extra + "</g>";
  }

  /* ---------- mechanical pencil: exploded left→right ---------- */
  var PENCIL = {
    eraser: "<rect x='16' y='47' width='15' height='26' rx='4'/>",
    cap: "<rect x='35' y='44' width='16' height='32' rx='5'/>",
    clip: "<path d='M58 44h30c8 0 10 6 6 11H58z'/><path d='M64 44h18v11'/>",
    barrel: "<rect x='58' y='42' width='104' height='36' rx='8'/><path d='M70 50h80v20H70z'/>",
    magazine: "<rect x='76' y='53' width='78' height='14' rx='7'/><path d='M86 60h58' stroke-dasharray='2 6'/>",
    rod: "<path d='M44 60h104' stroke-width='4'/><path d='M150 60h14'/>",
    spring: "<path d='M150 52c-7 3-7 5 0 8s7 5 0 8'/><path d='M142 52h-6M142 68h-6'/>",
    clutch: "<path d='M160 50l16 10-16 10z'/><path d='M160 50h-8v20h8'/>",
    body: "<rect x='58' y='42' width='108' height='36' rx='8'/>",
    sleeve: "<rect x='176' y='52' width='20' height='16' rx='2'/><path d='M196 55h6M196 65h6'/>",
    cone: "<path d='M196 44h14l18 12v8l-18 12h-14z'/><path d='M224 58h10v4h-10z'/>"
  };
  var pencil = {
    cap: PENCIL.cap, erase: PENCIL.eraser, clip: PENCIL.clip, body: PENCIL.barrel,
    magazine: PENCIL.magazine, rod: PENCIL.rod, spring: PENCIL.spring, clutch: PENCIL.clutch,
    sleeve: PENCIL.sleeve, cone: PENCIL.cone
  };

  /* ---------- bicycle rim brake: lever on the left, caliper on the right ---------- */
  var BRAKE = {
    lever: "<path d='M16 34h20v46H16z'/><path d='M36 40c16 2 24 12 24 22'/><circle cx='40' cy='58' r='3'/>",
    cable: "<path d='M62 58C92 58 112 34 146 34' stroke-dasharray='6 4'/><circle cx='62' cy='58' r='3'/>",
    housing: "<path d='M74 58h16M98 52c10-12 22-18 40-18h8'/>",
    arm: "<path d='M150 40l14-8 10 12-12 8z'/><path d='M150 70l14 8 10-12-12-8z'/><path d='M172 56v8'/>",
    pad: "<rect x='166' y='46' width='11' height='15' rx='2'/><rect x='166' y='63' width='11' height='15' rx='2'/>",
    padspring: "<path d='M146 44c-7-5-13-1-13 5s6 10 13 5'/><path d='M146 78c-7 5-13 1-13-5s6-10 13-5'/>",
    barrel: "<rect x='112' y='28' width='12' height='16' rx='2'/><path d='M118 22v6M112 36h-8'/>",
    pivot: "<circle cx='150' cy='52' r='4'/><circle cx='150' cy='70' r='4'/><path d='M150 44v-8'/>"
  };
  /* the wheel + rim the pads squeeze, drawn as context for every brake part */
  var RIM = "<circle cx='196' cy='60' r='30' stroke-dasharray='4 6'/><path d='M226 60h8M196 30v-6'/>";
  var brake = {};
  Object.keys(BRAKE).forEach(function (k) { brake[k] = RIM; });

  /* ---------- USB flash drive: shell cut open, board visible ---------- */
  var USB = {
    plug: "<path d='M6 50h34v20H6z'/><path d='M14 56h7M27 56h7M14 64h7M27 64h7'/>",
    board: "<rect x='40' y='50' width='168' height='20' rx='2'/>",
    shell: "<path d='M34 42h176v6H34z'/><path d='M34 72h176v6H34z'/><path d='M34 48v24M210 48v24'/>",
    crystal: "<rect x='70' y='54' width='13' height='13' rx='6'/><path d='M76.5 54v13'/>",
    caps: "<path d='M56 52v16M60 52v16'/><path d='M88 52v16M92 52v16'/>",
    controller: "<rect x='100' y='52' width='38' height='17' rx='2'/><path d='M105 57h28M105 61h22M105 65h26'/>",
    nand: "<rect x='146' y='50' width='44' height='20' rx='2'/><path d='M152 55v10M161 55v10M170 55v10M179 55v10'/>",
    led: "<circle cx='196' cy='60' r='4'/><path d='M200 56l3-3'/>",
    resistors: "<rect x='60' y='60' width='9' height='5' rx='1'/><rect x='90' y='60' width='9' height='5' rx='1'/>"
  };
  var usb = {
    shell: USB.shell, plug: USB.plug, controller: USB.controller, nand: USB.nand,
    crystal: USB.crystal, caps: USB.caps, led: USB.led, resistors: USB.resistors
  };
  /* the board is context for every chip on it */
  var BOARD = USB.board + "<path d='M40 60h20M212 60h-6'/>";

  var MAP = {
    pencil: { parts: PENCIL, ctx: "", all: [PENCIL.eraser, PENCIL.cap, PENCIL.clip, PENCIL.barrel, PENCIL.sleeve, PENCIL.cone] },
    brake: { parts: BRAKE, ctx: RIM, all: [BRAKE.lever, BRAKE.cable, BRAKE.arm, BRAKE.pad, BRAKE.pivot] },
    usb: { parts: USB, ctx: BOARD, all: [USB.shell, USB.plug, USB.controller, USB.nand] }
  };

  return function (itemId, partId) {
    var g = MAP[itemId];
    if (!g) return HEAD + END;
    var solid = g.parts[partId] || "";
    var ctx = g.ctx || "";
    var ghost = g.all.filter(function (x) { return x !== solid; }).join("");
    return HEAD + hint(ghost + ctx) + "<g " + SOLID + ">" + solid + "</g>" + END;
  };
})();
