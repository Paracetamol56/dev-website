---
title: Mapping numbers to colours
description: How to choose a colour map that shows your data and nothing else
tags:
  - data-visualization
  - computer-graphics
release: 2026-12-20T12:00:00.000Z
listed: true
---

<script>
  import Sandbox from './mapping-numbers-to-colours/Sandbox.svelte';
  import Solid from './mapping-numbers-to-colours/Solid.svelte';
  import Mix from './mapping-numbers-to-colours/Mix.svelte';
  import Vision from './mapping-numbers-to-colours/Vision.svelte';
  import Builder from './mapping-numbers-to-colours/Builder.svelte';
</script>

Here are a few smooth hills, with no edge anywhere. Try some standard colour maps on them.

<Sandbox />

With Jet and Rainbow, bright rings appear around the hills. They come from the colours: yellow and cyan look brighter than red and blue, so the eye sees a ridge where there is none.

## What a colour space is

A colour space is a way of writing a colour as three numbers. The same orange can be `rgb(255 140 0)`, `hsl(33° 100% 50%)` or `oklch(0.75 0.18 58°)`. These all describe one colour. The difference is what the numbers mean, and who they were made for.

Some spaces describe the screen: how much red, green and blue light to send out. Others describe what we see: how light a colour looks, how vivid it is, and its hue. These try to make equal steps in the numbers look like equal steps to the eye, which is exactly what a colour map needs.

**sRGB** is the screen's own language, used by every display and web page. It is easy for hardware, but equal steps do not look equal: full green looks much brighter than full blue.

**HSL** rearranges sRGB into hue, saturation and lightness, to make colour pickers easier to use. Its lightness is just a formula on the screen values, so yellow and blue at the same "50%" look very different.

**CIELAB**, from 1976, was the first widely used space built around the eye. It has a lightness and two colour axes, green to red and blue to yellow. It works fairly well, but not perfectly: blue, for example, turns purple as it gets lighter.

**OKLab**, created by Björn Ottosson in 2020, keeps the same layout and fixes most of those flaws with newer data and simpler maths. **OKLCH** is OKLab written as lightness, chroma (how far from grey) and hue angle, which is easier to work with by hand.

In short, sRGB and HSL tell the screen what to do, while CIELAB and OKLab describe what you see, and OKLab does it better.

## A colour map is a path

To colour a value, scale it between 0 and 1, then use it to move along a path through a colour space. A good path climbs steadily from dark to light.

<Solid />

Viridis climbs all the way. Jet goes up, then comes back down.

## Same colours, different paths

The space also decides what lies between two colours. From blue to white, CIELAB, the classic perceptual space, drifts through purple. OKLab stays blue.

<Mix />

## Testing when vision is different

About 1 man in 12 and 1 woman in 200 see red and green differently. A colour map has to work for them too.

Here is a hill on the left and a hollow on the right. With the red-green map, some readers can hardly tell which is which. Viridis and Cividis still work, because they also go from dark to light.

<Vision />

## Build your own

The recipe: raise the lightness in a straight line, and let the hue turn along the way.

<Builder />

## References

- [Color Map Advice for Scientific Visualization](https://www.kennethmoreland.com/color-advice/), Kenneth Moreland
- [A perceptual color space for image processing](https://bottosson.github.io/posts/oklab/), Björn Ottosson, who created OKLab
- [Good Colour Maps: How to Design Them](https://arxiv.org/abs/1509.03700), Peter Kovesi
- [A Physiologically-based Model for Simulation of Color Vision Deficiency](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html), Machado, Oliveira and Fernandes, used for the colour blindness views
- [Colour blindness](https://www.colourblindawareness.org/colour-blindness/), Colour Blind Awareness, for how common it is
