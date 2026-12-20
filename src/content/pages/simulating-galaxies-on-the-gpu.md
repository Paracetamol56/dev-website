---
title: Simulating galaxies on the GPU
description: How I moved my Barnes-Hut galaxy simulation from the CPU to compute shaders
tags:
  - simulation
  - astronomy
  - computer-graphics
release: 2026-12-20T18:00:00.000Z
listed: true
---

<script>
  import CodeBlock from '$lib/components/CodeBlock.svelte';
  import SortedTree from './simulating-galaxies-on-the-gpu/SortedTree.svelte';
  import StepTimes from './simulating-galaxies-on-the-gpu/StepTimes.svelte';
</script>

The aim of my [Barnes-Hut article](/pages/barnes-hut) was to simulate galaxies. The algorithm saves a lot of work, but back then I was limited by the CPU: my simulation had 10,000 stars, when a real galaxy has billions.

So I developed a version that runs on the graphics card, with compute shaders. It computes one step for a million stars in 18 milliseconds.

<video class="my-4 mx-auto block w-full max-w-4xl" controls muted preload="none" poster="/img/simulating-galaxies-on-the-gpu/galaxy.webp" aria-label="A million stars forming a galaxy with spiral arms, computed on the GPU"><source src="/img/simulating-galaxies-on-the-gpu/galaxy.mp4" type="video/mp4" /></video>

## What was slow

At each step, the CPU version inserts the stars one by one into an octree, computes the mass of each cell, then computes the force on each star.

The forces already use every CPU core. The tree uses only one, because each insertion depends on the previous ones. With 500,000 stars, a step takes 640 ms, and 440 of them go into the tree.

A graphics card can do thousands of things at once, but only if they don't depend on each other. The forces could move there almost unchanged. The tree needed another method.

## Compute shaders

Most shaders are there to draw: they place triangles or colour pixels. A compute shader is free to calculate anything. The graphics card starts thousands of copies of the same small program, and each copy works on its own piece of data, here one star.

The stars are stored in buffers, large arrays in the memory of the graphics card that every copy can read and write:

<CodeBlock>

```glsl
layout(std430, binding = 0) buffer Positions { vec4 positions[]; }; // w: mass
layout(std430, binding = 1) buffer Velocities { vec4 velocities[]; };
```

</CodeBlock>

They stay there from one step to the next, so nothing has to be copied back and forth. This shader, slightly simplified, moves the stars:

<CodeBlock>

```glsl
layout(local_size_x = 256) in;

uniform int starCount;
uniform float moveStep;

void main() {
  uint star = gl_GlobalInvocationID.x;
  if (star >= uint(starCount))
    return;
  positions[star].xyz += velocities[star].xyz * moveStep;
}
```

</CodeBlock>

There is no loop over the stars. Each copy reads its own number, `gl_GlobalInvocationID`, and takes care of the star with that number.

Copies run in groups of 256. The last group is rarely full, so the `if` stops the copies that have no star.

### Working together

Copies run in no particular order, so they need a few rules to share their work:

- **Barriers** make the next shader wait until the previous one has finished. The forces, for example, need the complete tree.
- **Atomic operations** let several copies change the same number without losing anything. This is how the stars in each pixel are counted.
- **Shared memory** is a small and fast memory for each group. The sort loads blocks of 512 values into it and orders them there, which avoids many trips to the main memory.

## Sorting instead of inserting

Space is cut into a fine grid, and each star gets the number of its cell, its [Morton code](https://en.wikipedia.org/wiki/Z-order_curve), made by mixing the bits of its coordinates. Then the stars are sorted by code.

Once they are sorted, the tree is already there: stars whose codes start with the same bits are in the same part of space. Here it is in 2D. Hover the tree to see which part each node covers.

<SortedTree />

In 2012, Tero Karras showed that each node of this tree can be found on its own, just by looking at the sorted list. So the graphics card can build all of them at the same time.

A step is now a series of shaders:

1. **Codes:** compute the Morton code of each star.
2. **Sort:** sort the codes with a [bitonic sort](https://en.wikipedia.org/wiki/Bitonic_sorter), which always compares the same pairs, whatever the data, so it is easy to run in parallel.
3. **Tree:** find the two children of each node.
4. **Masses:** go up from the stars to the root. The second child to arrive computes its parent, because both masses are then known.
5. **Forces:** each star goes down the tree, with the same theta rule as before.
6. **Move:** update the positions.

Two more shaders draw the image: one counts the stars in each pixel, the other turns the count into a colour.

## The result

<StepTimes />

With 500,000 stars, the GPU tree is about 70 times faster than the CPU one. My tests also check that both give the same forces, to about 0.1%.

I tried two other versions. Comparing every pair of stars on the GPU needs no tree, and it wins for a few thousand stars. But with 200,000, it is as slow as the CPU tree: a faster machine does not replace a better algorithm. Building the tree on the CPU and computing only the forces on the GPU is better, but still 9 times slower than the full GPU version with a million stars.

You can download the simulation from itch.io. It needs a graphics card that supports OpenGL 4.3.

<div class="mt-4 flex flex-wrap justify-center gap-3">
  <a
    target="_blank"
    href="https://paracetamol56.itch.io/barnes-hut"
    class="content-ignore whitespace-nowrap rounded-md bg-ctp-mauve px-3 py-1 font-semibold text-ctp-mantle
      shadow-md shadow-ctp-crust transition-opacity hover:opacity-80 active:opacity-60"
  >Download for Windows</a>
  <a
    target="_blank"
    href="https://paracetamol56.itch.io/barnes-hut"
    class="content-ignore whitespace-nowrap rounded-md bg-ctp-mauve px-3 py-1 font-semibold text-ctp-mantle
      shadow-md shadow-ctp-crust transition-opacity hover:opacity-80 active:opacity-60"
  >Download for Linux</a>
</div>

## References

- [Maximizing Parallelism in the Construction of BVHs, Octrees, and k-d Trees](https://research.nvidia.com/publication/2012-06_maximizing-parallelism-construction-bvhs-octrees-and-k-d-trees), Tero Karras
- [Barnes-Hut](/pages/barnes-hut), the first article
