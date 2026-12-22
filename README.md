# ToyCity

Explore Button Bay, a toy city with live traffic, pedestrians, bikes, rail crossings, and a highway.

Download the repository and open **index.html** in a WebGL 2 browser. The simulator runs offline.

![Button Bay camera views](Button-Bay.jpg)

## Controls

- Use WASD to pan and the up and down arrows to zoom.
- Click a vehicle to follow it or a house for its doorbell camera.
- Press N in a vehicle view to toggle GPS. Choose a destination or click the map to switch scale.
- Press B to find highway traffic and E to request an exit.
- Press 1–9 or 0 to switch cameras. Press minus for the train and V to cycle train views.
- Press Space to pause and Esc to return to the city.

## Development

Run `python3 viewer.py` from the project root to regenerate `toy.html` and `Button-Bay.html`. Copy `toy.html` to `index.html` after rebuilding.

## Videos

[Download the MP4s from the release](https://github.com/huyckkid14/ToyCity/releases/tag/v1.0.0). See [the video guide](VIDEO.md) for the original shot order and rendering notes.
