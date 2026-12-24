# Mobile studio • preview 1

Built on Fullban SEQ-TRAK v9ay, commit 030f7f0fb7f962ccd08827ad0fa634f917266ddd.
The upstream application, artwork and MIDI implementation are Fullban's. This fork adds a mobile controller and page editing.

## Try it

Open index.html in Chrome to explore the layout. For Android Bluetooth serve the build over HTTPS in a dedicated site or use Chrome localhost via USB port forwarding. The original fullbann.github.io URL still runs upstream. Close other MIDI apps first. On SEQTRAK hold ALL and press SWING, then use MIDI → Connect Bluetooth. Keep the AKAI connected directly to SEQTRAK.

1. Open AKAI MPK. With playback stopped tap K1, Learn, then turn the first knob. Repeat for the other knobs and pads. Tap A or B to match the bank on the hardware. The red stick shows pitch bend and CC1. Knob pointers show the last received values. The keyboard shows incoming notes only. The graphic shows notes 48–72. The live readout covers all notes. Mappings are stored in this browser.
2. Start in Monitor only. For a test use a spare project, select a knob and choose a destination. Enable mapped output only if you understand that the original CC still reaches the SEQTRAK directly. This app cannot suppress it. Choose a local knob destination in the top track menu, or learn a pad and pick a track from its destination menu to switch targets when output is enabled. They do not reprogram the AKAI or redirect its keys. Selecting a physical SEQTRAK track follows it again. A transport start detected by the app disarms output. Source detection is not reliable during playback.
3. Select a synth track with a multi-page pattern. In Sequencer choose Piano Roll. Tap P1–P8 to zoom to a page, Fit to return, or pan with two fingers. Copy page then choose an empty destination and Paste. Duplicate copies to the next empty adjacent page. Notes belong to the page where they start. Note timing, velocity, pitch and gate are preserved. Automation and parameter locks are not copied. Use Show controls to change patterns and lengths. Length buttons write to hardware.
4. Back up the project before any writes. Edits use Fullban's existing undo and write path. Bluetooth writes are not atomic. After a lost connection, reread the track before continuing.

## Development

Push to main to run tests and deploy the built site to GitHub Pages. To test locally run

    python3 src/build.py index.html
    python3 tests/studio.py

The test uses Python Playwright with Chromium installed. Set CHROMIUM to override its browser path. Tests inject MIDI events and mock page writes. Real hardware verification is pending.

This preview covers pages within one piano-roll pattern. A song arrangement across scenes, drum page edits, automatic AKAI programming and Yamaha download management remain future work.
