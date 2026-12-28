# Valve

Take an everyday object apart, piece by piece, and find out what every part is actually for.

**[Open Valve →](https://baimoyan2005.github.io/valve/)** · built for [Quest #24040 — Take it apart](https://github.com/pollinations/pollinations/issues/24040)

[![Made with pollinations.ai](https://pollinations.ai/badge-made-with.svg)](https://pollinations.ai/?ref=badge)

![Valve, the object picker](screenshot-pick.png)

## What it is

Three ordinary things — a 0.5 mm mechanical pencil, a bicycle rim brake and a USB flash drive — each broken
into eight to ten real parts across three layers. You open a layer, click a part, and you get:

- what it is for, what it is made of, and one detail worth knowing;
- a two-sentence explanation written by the model from those facts;
- one question: given a description, which part of this object is it?

When you have read every part, a short reassembly quiz checks whether the names stuck.

![A part opened up](screenshot-part.png)

## Why the facts can be trusted

The model is not allowed to decide what an object contains. Parts, materials, roles and facts live in
[`data.js`](data.js) as a fixed list, taken from public service manuals, spec sheets and teardown write-ups.
The model only does three things:

1. rewords the explanation using **only** the facts it is handed;
2. writes one multiple-choice question with three distractors drawn from **other real parts** of the same object;
3. writes the four reassembly descriptions, again from the given list.

Every option in every quiz is validated against the real part names, so a hallucinated part cannot reach the page.

## Drawings

The diagrams in [`draw.js`](draw.js) are hand-written SVG exploded views: the whole object in a faint outline,
the part you are looking at drawn solid. They cost nothing to render and never invent a component.

There is also an optional button to paint the current part with `black-forest-labs/flux.1-schnell`
(0.002 pollen an image, not a paid-only model). Those images are labelled as illustrations, not photographs,
because image models do invent details.

## Signing in and paying

Valve uses the [Pollinations sign-in widget](https://github.com/pollinations/pollinations/blob/main/BRING_YOUR_OWN_POLLEN.md)
(`polli-connect`) and calls `gen.pollinations.ai` directly from the browser. You pay for your own calls:

| Step | Model | Rough cost |
| --- | --- | --- |
| Explanation for one part | `openai/gpt-5.4-nano` | ~$0.0002 |
| One part question | `openai/gpt-5.4-nano` | ~$0.0002 |
| Reassembly quiz (once) | `openai/gpt-5.4-nano` | ~$0.0006 |
| Optional illustration | `black-forest-labs/flux.1-schnell` | 0.002 pollen |

A full object is about **$0.003**. The app shows what the round actually cost on the result screen.

## Run it locally

It is a static site with no build step and no backend:

```bash
python -m http.server 8080
# then open http://127.0.0.1:8080/
```

Files: [`index.html`](index.html), [`styles.css`](styles.css), [`app.js`](app.js), [`data.js`](data.js), [`draw.js`](draw.js).

The only network calls are to `gen.pollinations.ai` (model replies, optional image) and the Pollinations UI
component on jsDelivr.

## Licence

MIT — see [LICENSE](LICENSE).
