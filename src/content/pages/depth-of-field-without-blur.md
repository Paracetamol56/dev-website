---
title: Depth of field without a blur pass
description: How I made the animated 3D header of my portfolio, with a fake depth of field in pure WebGL
tags:
  - web-dev
  - webgl
  - computer-graphics
release: 2026-12-19T12:00:00.000Z
listed: true
---

<script>
  import CodeBlock from '$lib/components/CodeBlock.svelte';
  import Scene from './depth-of-field-without-blur/Scene.svelte';
  import DiscRow from './depth-of-field-without-blur/DiscRow.svelte';
  import BlurCurve from './depth-of-field-without-blur/BlurCurve.svelte';
  import LineShape from './depth-of-field-without-blur/LineShape.svelte';
  import Chord from './depth-of-field-without-blur/Chord.svelte';
  import ToneCurve from './depth-of-field-without-blur/ToneCurve.svelte';
</script>

I wanted an animated 3D header for [my portfolio](https://matheo-galuba.com): a wireframe shape turning slowly, with the shallow focus of a photo taken with a wide-open lens. This is how I made it in pure WebGL, with no 3D library and a depth of field that is completely fake.

Here it is, running in your browser. Open the aperture, move the focus, then switch on the shapes to see the trick this article is about.

<Scene />

## Blur first, draw second

The usual way to get depth of field is to draw a sharp image, then blur it in a second pass, using the distance stored for each pixel to decide how much. The [WebGL Field](https://webglsamples.org/field/field.html) demo is a good example: it draws a sharp field of grass, makes a blurred copy of the image, then mixes the two according to the depth of each pixel.

This works well for solid objects. It fits a wireframe badly, because the lines are thin, transparent and overlapping. A single pixel can show a sharp line in front of a very blurry one, but it can only store one distance.

So I never blur anything. Each line is drawn already blurred, the way a lens would have shown it.

In a camera, a point that is out of focus spreads into a disc, and its light is shared over that disc. A line is a row of points, so a blurry line is a row of overlapping discs. Add more points below and watch the discs melt into a smooth band.

<DiscRow />

Drawing hundreds of discs per line would be slow. Luckily, the sum of an infinite number of them has a short formula, and the graphics card can evaluate it directly for each pixel. The rest of the article builds that formula, one step at a time.

## Step 1: how blurry is this point?

Only the distance to the camera decides it. The radius of the blur disc, called the [circle of confusion](https://en.wikipedia.org/wiki/Circle_of_confusion), is one line of GLSL:

<CodeBlock>

```glsl
uAperture * abs(1.0 / uFocus - 1.0 / depth)
```

</CodeBlock>

It is zero at the focus distance and grows on both sides, but not equally.

<BlurCurve />

In front of the focus, the blur rises steeply. Behind it, the blur levels off, which is why a distant background looks evenly soft. A real lens behaves the same way, and the aperture only stretches the curve vertically.

The curve also goes flat at the top when the blur gets very large. That part is not physics: I cap the radius at 12% of the canvas height, so that a line passing right next to the camera cannot cover the whole screen.

## Step 2: a shape around each line

The graphics card has to know which pixels a blurry line can touch. The vertex shader moves both ends of the line into camera space, divides by the depth to get pixels, then places 4 corners around the line. Each corner is pushed out by the blur radius of its own end.

<LineShape />

Since each end has its own radius, a line can be crisp on one side and melt away on the other. Put A on the focus line and pull B far behind it to see this.

These 4 corners are the only geometry there is. The header has 1,056 lines: 816 for the main shape and 120 for each sphere. With instancing, all the lines of an object go out in a single draw call, so a full frame takes 5 of them: the shape, the two spheres, the particles and the final image.

## Step 3: how much light reaches this pixel?

This is the heart of the trick. Instead of asking which discs cover a pixel, turn the question around: centre one disc on the pixel, and look at how much of the line falls inside it. The answer is the same, and this time there is only one disc.

<Chord />

Call $R$ the radius of the disc, $y$ the distance between the pixel and the line, and $x$ the position of the pixel along it. Pythagoras gives half the width of the disc at the height of the line:

$$
chord = \sqrt{R^2 - y^2}
$$

The covered part goes from $x - chord$ to $x + chord$, cut at both ends of the line. Multiply it by the width of the line, divide by the area of the disc, and you have the light:

<CodeBlock>

```glsl
float chord = sqrt(R * R - y * y);
float covered = min(len, x + chord) - max(0.0, x - chord);
float light = width * covered / (PI * R * R);
```

</CodeBlock>

Dividing by the area is what makes it look right. Change the radius in the figure above: the curve gets wider and lower, or narrower and taller, but away from the ends of the line the area under it never changes. A blurry line gives out exactly as much light as a sharp one, only more spread out.

The real shader then bends the rule: it compresses the light of each line a little, with the same kind of curve as in step 5, so that the sharpest lines do not outshine everything else.

The formula is exact for an infinitely thin line with the same blur all along it. When the two ends have different radii, the shader uses the radius interpolated at the pixel, which is a close approximation.

### Free antialiasing

A line in perfect focus would have a radius of zero, and the formula would divide by zero. I keep the radius above 0.9 pixels:

<CodeBlock>

```glsl
float radius = max(circleOfConfusion(depth), 0.9);
```

</CodeBlock>

So even the sharpest line is blurred by about a pixel, which happens to be what antialiasing does. The header looks smooth with the browser's own antialiasing turned off.

## Step 4: particles

The floating dust is easier. A particle is a single point, so its blur is simply a disc, and its brightness drops as the disc grows. I cheat a little in two places. The edge is slightly brighter than the centre, as in many real bokeh photos, and the brightness never falls all the way to zero, so that the largest discs stay visible.

<CodeBlock>

```glsl
float rim = 0.75 + 0.5 * pow(min(d / vRadius, 1.0), 4.0);
```

</CodeBlock>

A few sine waves, different for each particle, make them drift slowly. They are computed in the vertex shader, so JavaScript only sends the current time.

## Step 5: from light to pixels

Light adds up, so I draw everything with additive blending: where lines cross, they glow. Nothing has to be sorted by depth either, since a sum does not depend on its order.

The total can be much brighter than white, so it goes into a floating-point buffer first. One last pass brings it back to what a screen can show. Simply cutting off everything above 1 would turn crossings into flat patches, so I compress the light with `1 - exp(-x * 1.25)` instead, which gets closer and closer to 1 without reaching it.

<ToneCurve />

That same pass lays the light over the dark background, then adds less than one colour level of noise. You cannot see the noise itself, but without it the dark gradients would show visible bands.

## Limitations

The price of this method is the area of the shapes. A very blurry line covers many pixels, and each one runs the formula, however faint the result. It suits a scene with a thousand lines and a moderate blur, not a dense mesh with a huge aperture. Solid surfaces are out of reach too, since nothing here can hide what is behind it.

For a glowing wireframe, those limits do not matter much. There is no blur to compute afterwards, sharp and blurry lines can cross without any halo, and the heart of the effect fits in three lines of GLSL.

## References

- [WebGL Field](https://webglsamples.org/field/field.html), a depth of field made the usual way, with a blur pass
- [Circle of confusion](https://en.wikipedia.org/wiki/Circle_of_confusion) on Wikipedia
- [WebGL2 instanced drawing](https://webgl2fundamentals.org/webgl/lessons/webgl-instanced-drawing.html) on WebGL2 Fundamentals
- [D3.js](https://d3js.org), used for the illustrations of this page
