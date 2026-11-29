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
    SleepNetwork.wheel(e);
}, {passive: false});
function resize() {
    AtlasTransition.syncSurface();
    render();
}
addEventListener('resize', resize);
document.fonts.ready.then(resize);

requestAnimationFrame(() => setTimeout(() => AtlasTransition.openGlobe(), 0));
