// Canvas host for the sleep globe. Drawing and interaction live in sleep-network.js.
const canvas = document.getElementById('map'),
    ctx = canvas.getContext('2d');
const background = getComputedStyle(document.documentElement).getPropertyValue('--background').trim() || '#050408';

function render() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, innerWidth, innerHeight);
    if (AtlasTransition.stage === 'detail') SleepNetwork.draw(ctx);
}

canvas.addEventListener('pointerdown', e => SleepNetwork.down(e));
canvas.addEventListener('pointermove', e => SleepNetwork.move(e));
canvas.addEventListener('pointerup', e => SleepNetwork.up(e));
canvas.addEventListener('pointercancel', () => SleepNetwork.leave());
canvas.addEventListener('pointerleave', () => SleepNetwork.leave());
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    // Inside the intro page the wheel turns pages instead of zooming.
    if (globeMode === 'embed') {
        parent.document.body.dispatchEvent(new parent.WheelEvent('wheel', {deltaY: e.deltaY, deltaMode: e.deltaMode, ctrlKey: e.ctrlKey, bubbles: true, cancelable: true}));
        return;
    }
    SleepNetwork.wheel(e);
}, {passive: false});
function resize() {
    AtlasTransition.syncSurface();
    render();
}
addEventListener('resize', resize);
document.fonts.ready.then(resize);

// The intro page frames this globe as 'embed' (rotate only), 'paused' (hidden) or 'full'.
let globeMode = null;
// Framed by the intro page: hide the side panel from the first paint, before the mode message arrives.
if (new URLSearchParams(location.search).has('orbit-reveal')) document.documentElement.classList.add('globe-embed');
function applyGlobeMode() {
    if (!globeMode || !SleepNetwork.model) return;
    if (globeMode !== 'paused') {
        document.documentElement.classList.toggle('globe-embed', globeMode === 'embed');
        SleepNetwork.setEmbedded(globeMode === 'embed');
        AtlasTransition.syncSurface();
        SleepNetwork.resume();
        render();
    } else SleepNetwork.stop();
    if (parent !== window) parent.dispatchEvent(new parent.CustomEvent('globemode', {detail: globeMode}));
}
window.setGlobeMode = mode => {
    globeMode = mode;
    applyGlobeMode();
};
addEventListener('sleepdetailready', applyGlobeMode);
addEventListener('keydown', e => {
    if (globeMode !== 'embed' || !['ArrowDown', 'PageDown', ' ', 'ArrowUp', 'PageUp'].includes(e.key)) return;
    e.preventDefault();
    parent.document.body.dispatchEvent(new parent.KeyboardEvent('keydown', {key: e.key, bubbles: true, cancelable: true}));
});

requestAnimationFrame(() => setTimeout(() => AtlasTransition.openGlobe(), 0));
