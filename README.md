# Coded SP-LiDAR: Bit-Efficient Histogram Coding and Guided Latent Recovery

[![Project page](https://img.shields.io/badge/Project-page-blue)](https://hashan-kavinga.github.io/Coded-SP-LiDAR/)
![Status](https://img.shields.io/badge/Status-under_review,_2027-b31b1b)
[![Demo](https://img.shields.io/badge/Demo-Windows-green)](static/demo/Coded-SP-LiDAR-demo.exe)
![Code](https://img.shields.io/badge/Code-not_released_yet-lightgrey)

> **Coded SP-LiDAR: Bit-Efficient Histogram Coding and Guided Latent Recovery**<br>
> Hashan K. Weerasooriya, Ryan Cheng-Hao Chen, Weijian Zhang, Stanley H. Chan<br>
> School of Electrical and Computer Engineering, Purdue University<br>
> Under review, 2027

<p align="center"><img src="static/images/readme/overview.gif" alt="How Coded SP-LiDAR works: scan, code, send, restore" width="90%"></p>

## Overview

Single-photon LiDAR records a histogram of photon arrival times at every pixel, far too much data to store or transmit.
Coded SP-LiDAR sends codebook indices instead:

- **on the sensor**, each 2 × 2 block of histograms is compressed to a short vector and replaced by the closest of 16,384
  learned codewords. Only its 14-bit number is sent: **3.5 bits per pixel**, over 2300× fewer than the full histogram;
- **at the receiver**, the same codebook turns the numbers back into codewords, and a latent restoration network, built on
  a pretrained geometric-diffusion model, cleans them up in a single step. A small decoder then gives **depth and reflectivity
  together**.

A photon-count map can also be sent, for 13.5 bits per pixel in total.

<p align="center"><img src="static/images/teaser_fig.jpg" alt="Overview of Coded SP-LiDAR and the bits each representation needs" width="100%"></p>

| What is sent | Bits per pixel | One 384 × 512 frame |
|---|---:|---:|
| Full histogram | 8192 | 1.6 Gb |
| Learned CSPH | 256 | 50 Mb |
| **Ours + count** | **13.5** | **2.7 Mb** |
| **Ours** | **3.5** | **0.69 Mb** |

## Method

<p align="center"><img src="static/images/method/architecture_full.png" alt="Architecture and training stages" width="100%"></p>

Training has three parts: (a) learn the code for noisy histograms, (b) learn a clean latent and its decoder from noise-free
histograms, and (c) learn to restore the clean latent from the received codewords.

## Results

Depth and reflectivity at the hard condition (1 signal photon per pixel, signal-to-background ratio 0.01):

<p align="center"><img src="static/images/readme/results_hard.jpg" alt="Results on Hypersim, NYUv2 and DIODE" width="100%"></p>

These frames come from a set selected to showcase the index-only model at this condition; they are not a random sample.
Depth is remapped to 1–5 m and scored without scale or shift alignment.

## Demo

[Download the Windows demo](static/demo/Coded-SP-LiDAR-demo.exe) (44 MB) and run it. It simulates the photons, codes them, and
restores depth and reflectivity, on 9 example scenes or on your own depth map and reflectivity image. The first start
downloads Python, PyTorch and the public Marigold base model, which takes several GB. An NVIDIA GPU is recommended.

## Data

| Dataset | Used for |
|---|---|
| [Hypersim](https://github.com/apple/ml-hypersim) | training and held-out tests |
| [NYUv2](https://cs.nyu.edu/~fergus/datasets/nyu_depth_v2.html) | zero-shot tests |
| [DIODE](https://diode-dataset.org/) (indoor) | zero-shot tests |

Histograms with 1024 time bins are simulated from the depth and reflectivity images:

| Condition | Signal photons per pixel | Signal-to-background ratio |
|---|---:|---:|
| Easy | 10 | 3 |
| Medium | 2 | 0.5 |
| Hard | 1 | 0.01 |

## Project page

The [project page](https://hashan-kavinga.github.io/Coded-SP-LiDAR/) has the overview video and an interactive comparison with the baselines.

The page is built with the [Nerfies](https://github.com/nerfies/nerfies.github.io) template, with a style inspired by the
[IPE project page](https://inverse-physics-engine.github.io/).
