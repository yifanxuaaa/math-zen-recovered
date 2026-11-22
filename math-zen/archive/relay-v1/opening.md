### What it does

A VAE is two networks that pass a note. The first looks at a picture and writes a short note about it. The second reads only the note and tries to draw the picture again. They are trained together, until the copy looks like the original.

![Green Claude, the encoder, looks at a picture of a heart and marks a spot on a small map, with a circle around it. Orange Claude, the decoder, sees only one spot drawn from that circle and paints the heart again. A dashed circle on the map shows the region that all notes should share.](assets/relay.svg)

Green Claude is the first network, the encoder. Orange Claude is the second, the decoder. Press Play: they work in rounds.

- **Green's turn:** Green looks at the picture and marks where it belongs on a small map, with a circle around the mark for "give or take".
- **The draw:** one spot is picked at random inside the circle. That spot is the note.
- **Orange's turn:** Orange sees only the spot and paints the picture it thinks the spot came from.

Two things are asked of them at once. The copy should match the original, and the circles of all pictures should stay inside one shared region of the map, close together and without gaps. The second request is what turns a copying machine into a generator. Once the region is full, any spot in it is a note that Orange can read. Pick one at random, and Orange paints a picture that nobody showed it.
