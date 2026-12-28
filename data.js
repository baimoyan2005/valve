/* Valve — item data. Facts checked against public service manuals, teardowns and spec sheets.
   depth: 0 = still assembled, 1 = opened once, 2 = a component opened up.
   Every part: id, name, layer, role (what it is for), material, fact (one verifiable detail). */
window.VALVE_ITEMS = [
  {
    id: "pencil",
    name: "Mechanical pencil",
    tagline: "0.5 mm · a stack of small mechanisms inside a plastic tube",
    blurb: "Nothing here is electronic. Every part is there to do one thing: push lead forward, then hold it still while you press down.",
    parts: [
      { id: "cap",      name: "Push-button cap",      layer: 0, opens: 1, role: "You press it to push lead out. It also stops the eraser from rattling out of the top.",
        material: "ABS plastic", fact: "On most 0.5 mm pencils the cap also hides a cleaning pin you can pull out." },
      { id: "body",     name: "Barrel",               layer: 0, opens: 2, role: "The tube you hold. It keeps the lead magazine straight so lead cannot bend.",
        material: "ABS plastic", fact: "Pencil barrels are thin-walled tubes: most of the volume is empty space for spare lead." },
      { id: "erase",    name: "Eraser",               layer: 0, opens: 0, role: "Rubber at the top, on a small holder, so you can fix a line without a separate eraser.",
        material: "Thermoplastic rubber", fact: "These erasers are usually a separate replaceable piece, not moulded into the cap." },
      { id: "cone",     name: "Tip cone",             layer: 1, opens: 0, role: "Tapers the pencil down to where the lead leaves it, so you can see exactly where the line starts.",
        material: "Brass, often chrome-plated", fact: "On quality pencils the cone unscrews, which is how you clear a jammed lead." },
      { id: "sleeve",   name: "Lead guide sleeve",    layer: 1, opens: 0, role: "A narrow tube that supports the last few millimetres of lead so it snaps less often.",
        material: "Brass or steel", fact: "The sleeve is why mechanical pencils write a consistent line: without it the lead would flop about." },
      { id: "clutch",   name: "Clutch (chuck)",       layer: 1, opens: 2, role: "Grips the lead. It lets the lead slide down when you press, and clamps it when you write.",
        material: "Hardened steel jaws", fact: "This is the single part that separates a mechanical pencil from a propelling pencil that just drops lead." },
      { id: "spring",   name: "Return spring",        layer: 1, opens: 0, role: "Pushes the clutch back up after each press, so the mechanism resets for the next click.",
        material: "Spring steel", fact: "One compression spring, about 10 mm long, does the whole reset action." },
      { id: "magazine", name: "Lead magazine",        layer: 1, opens: 0, role: "Holds spare leads in line behind the one in use, feeding them forward one at a time.",
        material: "Polypropylene tube", fact: "0.5 mm lead is sold in fixed lengths (usually 60 mm) because the magazine is built for that length." },
      { id: "rod",      name: "Push rod",             layer: 2, opens: 0, role: "The plunger between the cap and the clutch. It turns your click into a short downward push.",
        material: "Steel wire", fact: "It travels only a couple of millimetres per click — the lead advances about 0.5–0.7 mm." },
      { id: "clip",     name: "Pocket clip",          layer: 0, opens: 0, role: "Holds the pencil to a pocket or notebook so it does not roll off a desk.",
        material: "Spring steel", fact: "The clip is usually a separate sprung piece, screwed or snapped onto the barrel." }
    ]
  },
  {
    id: "brake",
    name: "Bicycle rim brake",
    tagline: "The front brake off an ordinary city bike",
    blurb: "A hand lever, a cable, and two arms that squeeze a rubber pad on the wheel's rim. Almost every part is there to turn a small hand movement into a large clamping force.",
    parts: [
      { id: "lever",    name: "Brake lever",          layer: 0, opens: 1, role: "Where your hand goes. Its shape gives you leverage, so a light pull becomes a strong tug on the cable.",
        material: "Cast aluminium", fact: "Levers are shaped to fit two fingers: most braking is done with the index and middle finger only." },
      { id: "cable",    name: "Inner cable",          layer: 0, opens: 0, role: "Carries the pull from the lever back to the brake arms. It is what actually moves.",
        material: "Braided steel, 1.5–1.6 mm", fact: "Only the inner cable moves; the outer housing stays still and just guides it." },
      { id: "housing",  name: "Outer housing",        layer: 0, opens: 0, role: "A stiff tube that lets the cable take a bend without losing the pull, and protects it from grit.",
        material: "Coiled steel or Kevlar-reinforced plastic", fact: "Poorly cut housing ends are a common cause of spongy brakes, because the cable rubs and compresses." },
      { id: "arm",      name: "Brake arm",            layer: 1, opens: 0, role: "Pivots on the frame and carries the pad. Two arms squeeze toward the rim from both sides.",
        material: "Forged aluminium", fact: "On a side-pull caliper both arms come from a single bolt; on a V-brake each arm has its own frame boss." },
      { id: "pad",      name: "Brake pad",            layer: 1, opens: 0, role: "The rubber block that rubs the rim and turns motion into heat. This is the part that wears out.",
        material: "Rubber compound on a metal shoe", fact: "Rim brake pads are designed to be replaced; the metal shoe behind them usually lasts for years." },
      { id: "padspring", name: "Pad return spring",   layer: 1, opens: 0, role: "Pulls the pad away from the rim when you let go, so the wheel spins freely.",
        material: "Spring steel", fact: "If this spring is bent, the pad drags and the rim gets hot — a classic cause of a squealing brake." },
      { id: "barrel",   name: "Barrel adjuster",      layer: 1, opens: 0, role: "A threaded knob that shortens or lengthens the housing, taking up slack as the cable stretches.",
        material: "Aluminium or steel", fact: "Cables stretch slightly in the first weeks, and the barrel adjuster is there to absorb that without tools." },
      { id: "pivot",    name: "Pivot bolt",           layer: 2, opens: 0, role: "The bolt each arm turns on. A smooth pivot is what makes the brake feel firm rather than mushy.",
        material: "Steel, with a bushing", fact: "Dirt in the pivot bushing is a common reason a brake stops returning properly." }
    ]
  },
  {
    id: "usb",
    name: "USB flash drive",
    tagline: "A 32 GB stick, opened up",
    blurb: "Three chips and a few passive parts on one small board. The clever part is that the drive has no moving parts at all — it stores charge, not motion.",
    parts: [
      { id: "shell",    name: "Outer shell",          layer: 0, opens: 1, role: "Protects the board, holds the plug steady, and gives your fingers something to grip when you pull it out.",
        material: "ABS or aluminium", fact: "Metal shells are often used as a heat path: flash chips get warm during long writes." },
      { id: "plug",     name: "USB plug",             layer: 0, opens: 1, role: "Four metal contacts and a metal shield. It carries power in and data in both directions.",
        material: "Nickel-plated steel shield", fact: "A USB 2.0 plug has four contacts; USB 3.0 plugs add five more behind them for extra data lanes." },
      { id: "controller", name: "Controller chip",    layer: 1, opens: 0, role: "The drive's brain: it talks USB on one side and flash memory on the other, and it manages where data is written.",
        material: "Silicon die in a plastic package", fact: "This chip also handles wear levelling, which spreads writes so one block does not wear out first." },
      { id: "nand",     name: "NAND flash memory",    layer: 1, opens: 0, role: "Where your files actually live. It keeps data with no power by trapping charge in tiny cells.",
        material: "Silicon die, stacked packages", fact: "NAND flash keeps data without power, but the cells wear out after a limited number of erase cycles." },
      { id: "crystal",  name: "Crystal oscillator",   layer: 1, opens: 0, role: "A tiny timing reference. The controller needs a steady clock to send and receive USB data at the right rate.",
        material: "Quartz in a metal can", fact: "USB timing is tight, so the crystal is one of the few parts that must be accurate to within a tiny margin." },
      { id: "caps",     name: "Decoupling capacitors", layer: 1, opens: 0, role: "Small reservoirs that smooth the 5 V supply so brief current spikes do not upset the chips.",
        material: "Ceramic", fact: "They sit as close to the chips as possible, because the wire itself adds resistance at high speed." },
      { id: "led",      name: "Activity LED",         layer: 1, opens: 0, role: "Flashes while data moves, so you know the drive is working and should not be pulled out.",
        material: "LED die in a plastic lens", fact: "Some drives leave this part out entirely to save a fraction of a cent." },
      { id: "resistors", name: "Series resistors",    layer: 2, opens: 0, role: "Damp the very fast data edges so the signal arrives cleanly at the plug instead of ringing.",
        material: "Thick-film resistors", fact: "They are usually a few ohms only — enough to tame the edge without slowing the signal." }
    ]
  }
];
