# Product — DNA Decoder

> Source of truth for *what* and *why*. Implementation detail belongs in architecture.md.
> Keep this current: if the product changes, change this file first.

## In one sentence

A small, pixel-art, pastel-coloured website that turns messages into DNA sequences
(A, C, G, T) and back, built to share with friends and family.

## Problem

Sending someone a message written as DNA is a fun puzzle or gift, but there is no simple,
nice-looking tool that does it with a fixed rule and handles accented letters (à, è, é, ò,
ù, ç, …). Decoding should also feel theatrical, as if the message were really being decoded
on screen, not just appear instantly.

## Users

Matteo plus friends and family, who open a shared link on a desktop or a phone. They are
not technical: the site must be obvious to use without instructions, and error messages
must be in plain language.

## Core experience

The site has two pages, **Encode** and **Decode**. The site opens on Decode, at the site
root. Encode lives at `encode/`. A pixel-style navigation bar between the two pages exists in
the markup, but it is hidden (commented out) for now (decided 2026-11-30), so Encode is
reached only by typing its URL. The old `decode/` URL redirects to the site root, so links
to it keep working. The site name "DNA Decoder" is centered at the top, and there is no
visible page heading. Just below the site name, on both pages, sits a pixel-art lab table.
It is picked at random from a set of 64 every time the page loads (added 2026-11-30).

Both pages share the same layout. On desktop there are two large text boxes side by side
with a gap between them. The left box is the input and the right box is the output, which
is read-only. The action button is large and sits on its own row below both boxes,
centered on the page (decided 2026-11-30). On narrow screens (phones) everything stacks in
this order: input box, button (centered), middle area, output box.

Both boxes on both pages always show a pixel-style scrollbar, even before anyone scrolls,
so it is obvious when a long text doesn't fit (added 2026-11-30). Some browsers don't let
a page restyle or pin their scrollbar, notably iOS Safari and Firefox on macOS. There the
browser's own scrollbar is used.

**Encoding.** The user types or pastes a message into the left box, for example
`Ciao è bello`, and presses **Encode**. The DNA appears in the right box straight away, with
no animation, as one continuous uppercase string. If the message contains characters that
can't be encoded (emoji, non-Latin scripts), nothing is encoded. A friendly error appears
instead, listing each offending character once, e.g. *"These characters can't be encoded:
😀 ✓"*. With only one offending character the wording is singular (*"This character
can't be encoded: 😀"*); decode errors follow the same rule. The user's input is left
untouched so they can fix it.

**Decoding.** The user pastes a DNA sequence into the left box and presses **Decode**. The
paste may carry other text above the DNA (instructions, a link) as long as a `====` line
separates the two. Only what follows that line is decoded (see *Decoder tolerance*). The
input is checked first. If it's invalid (letters other than A/C/G/T, a length that isn't a
multiple of 4, or a group of 4 that doesn't map to a supported character), a plain-language
error appears and nothing animates. If it's valid:

1. The output box clears and the **Decode** button is disabled.
2. An animation appears in the middle area between the two boxes. For now this is a
   pixel-style placeholder spinner; it will later be replaced by a gif that Matteo provides.
3. The decoded message is typed into the output box one character at a time. When the
   text grows past the bottom of the box, the box scrolls down by itself so the newest
   characters stay in view (added 2026-11-30). If the reader scrolls up during the
   reveal, the box stops following and stays where they put it. Once they scroll back to
   the bottom, it follows again.
4. When the last character appears, the animation disappears and the button is re-enabled.

The pacing is slow enough to read along. Messages reveal at a steady rate per character.
Long messages speed up so the whole reveal never takes more than 30 seconds. Very short
messages slow down so the reveal always lasts at least 1 second, long enough to see the
animation.

## The encoding rule

This rule is fixed and is the heart of the product. Changing it would make every message
encoded so far undecodable.

- Characters are first converted to their **Windows-1252** byte value (0–255).
- Each byte is split into four 2-bit pairs, **most significant pair first**.
- Each pair maps to a base, in alphabetical order: **A = 00, C = 01, G = 10, T = 11**.
- So **every character is exactly 4 bases**.

| Input | Byte | Bits | DNA |
|---|---|---|---|
| `C` | 0x43 | 01 00 00 11 | `CAAT` |
| `i` | 0x69 | 01 10 10 01 | `CGGC` |
| `a` | 0x61 | 01 10 00 01 | `CGAC` |
| `o` | 0x6F | 01 10 11 11 | `CGTT` |
| `è` | 0xE8 | 11 10 10 00 | `TGGA` |
| `’` | 0x92 | 10 01 00 10 | `GCAG` |
| `€` | 0x80 | 10 00 00 00 | `GAAA` |
| newline | 0x0A | 00 00 10 10 | `AAGG` |

`Ciao` → `CAATCGGCCGACCGTT`

**Supported characters:** every printable Windows-1252 character (space, ASCII letters,
digits and punctuation, all Latin-1 accented letters, and € “ ” ‘ ’ – — … and friends), plus
newline and tab. The decoder accepts exactly the set the encoder can produce. The 5 unused
Windows-1252 slots (0x81, 0x8D, 0x8F, 0x90, 0x9D) and other control characters are rejected
in both directions.

**Decoder tolerance:** the decoder ignores whitespace (spaces, line breaks, tabs) and letter
case, so `caat cggc` decodes the same as `CAATCGGC`.

**Header above a separator** (added 2026-11-30): a message shared from a pastebin can have
any text above the DNA. A *separator* is a line made only of `=` signs, at least 4 of them,
with optional spaces or tabs around them. If the input contains separators, the Decode page ignores
everything up to and including the **last** one. Only the text after it is checked and
decoded, so errors only ever mention characters below the separator. With no separator, the
whole input is decoded as before. A `====` in the middle of a line, or a line of only `===`,
is not a separator. If nothing follows the separator, it behaves like an empty box. The
Encode page doesn't produce headers or separators.

```
Some instructions
http://www.google.com/
====
CAATCGGCCGACCGTT      ← only this is decoded: "Ciao"
```

## Requirements

Must have:
- An Encode page and a Decode page with the layout described above. Decode is the home
  page. Navigation between them is hidden for now (see *Core experience*).
- The encoding rule exactly as specified, with round-trip correctness: decoding the encoder's
  output always returns the original message.
- Clear, plain-language errors for unsupported characters (encode) and invalid DNA (decode).
  Errors never wipe the user's input.
- A letter-by-letter decode reveal with an animation in the middle area, a total duration
  of at least 1 second and at most the cap, and the button disabled while it runs.
- The placeholder spinner built so that swapping in the final gif means replacing one asset
  file (plus at most a one-line change).
- A pixel-art look: pixel font for headings, labels and buttons; chunky stepped borders;
  light pastel palette. The text areas use a readable font that renders every accented
  character correctly. A random pixel-art lab table sits under the site name.
- Responsive layout that works on desktop and on phone browsers (iOS Safari, Android Chrome).
- Deployed as a static site at a public URL that can be shared by link.

Nice to have:
- A **Copy** button under the output box.
- Click or tap the output box during decoding to skip the animation and show the full
  message.
- Paste a message with a text header above a `====` line, and only the DNA below it is
  decoded (see *Header above a separator*).
- A small "How it works" panel showing the A/C/G/T rule table.
- A character counter or base counter under each box.

## Non-goals

- **Not encryption.** The rule is fixed and public; anyone who knows it can decode. No keys,
  passwords or secrecy.
- No characters outside Windows-1252: no emoji, no Cyrillic, Greek, CJK, etc.
- No backend: no accounts, storage, message history, or shareable message links.
- No biological realism: no codons, error correction, GC balance or anything else from real
  DNA storage schemes.
- No animation on the Encode page.
- English UI only; no translations.
- Light pastel theme only; no dark mode.
- The final decode gif is not part of this project's initial build. A placeholder spinner
  ships, and the gif slot is ready for it.

## Success criteria

- Unit tests pass for: the example vectors in the rule table above; round-trip of every
  supported character; rejection of unsupported characters and invalid DNA (bad letters,
  wrong length, unused or control byte values).
- On the deployed site, encoding `Ciao` shows `CAATCGGCCGACCGTT`, and decoding it reveals
  `Ciao` letter by letter with the spinner visible, which then disappears.
- Pasting `L’è bello… 5€` into Encode, then pasting the output into Decode, reproduces it
  exactly.
- Decoding the header example in *Header above a separator* reveals `Ciao`.
- Decoding a 500-character message finishes its reveal within the duration cap.
- The site is usable on a phone (stacked layout, no horizontal scrolling) and on a desktop.
- Replacing the placeholder with a gif is a one-file swap, documented in architecture.md.

## Open product questions

- **The gif:** size and aspect ratio aren't known yet. The middle area will be sized for a
  roughly square animation of about 96–128 px; revisit when the gif arrives.

## Assumptions

Defaults chosen during kickoff. Correct any that are wrong.

1. **Bit mapping** is A=00, C=01, G=10, T=11, most significant pair first. It's alphabetical,
   so easy to explain.
2. **Encoder output** is one continuous uppercase string with no spaces or line breaks; the
   text box wraps it visually.
3. **Unsupported characters block encoding** with an error rather than being silently
   replaced with `?` or dropped.
4. **Newline and tab are supported**, so multi-line messages work. Other control characters
   are not.
5. **Decode pacing** is 100 ms per character, with the whole reveal lasting at least
   1 second (confirmed 2026-11-29) and capped at 30 seconds. On 2026-11-30 the user found
   the original 50 ms per character too fast: the rate was halved and the cap raised from
   5 s to 30 s.
6. **The animation is visible only while decoding.** Otherwise the middle area is empty, or
   shows a static arrow on desktop.
7. **Navigation:** the site opens on Decode; each page has its own URL so it can be
   bookmarked or linked directly (Decode at the root, Encode at `encode/`). The old
   `decode/` URL redirects to the root. The nav bar is hidden for now (2026-11-30).
8. **Fonts:** a free pixel font (e.g. from Google Fonts) for headings and buttons, and a
   readable pixel-style or monospace font for the text areas. Both must cover Latin-1
   accented letters.
9. **Palette:** light pastels (pink, mint, lavender, butter yellow, baby blue) on a cream
   background, with dark-enough text for comfortable reading.
10. **Hosting:** GitHub Pages (confirmed 2026-11-29), built and deployed from `main` by a
    GitHub Action.
11. **Stack:** Vite + TypeScript with no UI framework, two HTML pages, and Vitest for the
    codec tests (chosen at kickoff; detail goes in architecture.md).
