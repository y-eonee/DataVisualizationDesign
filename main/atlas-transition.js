// Opens the full sleep globe and keeps its canvas sized to the visible area.
window.AtlasTransition = (() => {
    const screen = document.getElementById('detail-screen');
    const detailVisual = document.getElementById('detail-visual');
    const dayNames = {1: '평일', 2: '토요일', 3: '일요일'};
    let opened = false;

    function syncSurface() {
        const rect = detailVisual.getBoundingClientRect(),
            dpr = Math.min(devicePixelRatio || 1, document.documentElement.classList.contains('globe-embed') ? 1.5 : 2);
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, -rect.left * dpr, -rect.top * dpr);
    }

    function populate() {
        const selection = window.sleepRegionSelection,
            stats = selection.statistics;
        document.getElementById('detail-percent').textContent = '전체 유효 기록의 ' + stats.percentOfValid.toFixed(2) + '%';
        document.getElementById('detail-onset').textContent = SleepRegions.clock(stats.onsetMean) + (18 + stats.onsetMean >= 24 ? ' (다음 날)' : '');
        const minutes = Math.round(stats.durationMean * 60);
        document.getElementById('detail-duration').textContent = Math.floor(minutes / 60) + '시간 ' + (minutes % 60) + '분';
        document.getElementById('detail-days').textContent = [1, 2, 3].map(day => dayNames[day] + ' ' + stats.categoryCounts[day].toLocaleString()).join(' / ');
    }

    function openGlobe() {
        if (opened) return;
        const indices = [...SleepRegions.validIndices],
            records = indices.map(i => DATA[i]),
            categoryCounts = {1: 0, 2: 0, 3: 0};
        for (const row of records) categoryCounts[row[2]]++;
        window.sleepRegionSelection = {id: 'all', region: {id: 'all', number: 'ALL', name: 'All Sleep Records'}, recordIndices: indices, visibleRecordIndices: indices, records, visibleRecords: records,
            statistics: {count: indices.length, percentOfValid: 100, onsetMean: records.reduce((s, r) => s + r[0], 0) / records.length, durationMean: records.reduce((s, r) => s + r[1], 0) / records.length, categoryCounts}};
        opened = true;
        screen.hidden = false;
        screen.inert = false;
        screen.setAttribute('aria-hidden', 'false');
        screen.style.setProperty('--detail-reveal', 1);
        screen.classList.add('is-settled', 'is-overview');
        const detailInfo = document.getElementById('detail-panel');
        detailInfo.hidden = false;
        detailInfo.inert = false;
        document.body.classList.add('atlas-detail-active');
        populate();
        SleepNetwork.prepare(indices);
        syncSurface();
        document.getElementById('globe-loading').hidden = true;
        window.dispatchEvent(new CustomEvent('sleepdetailready', {detail: window.sleepRegionSelection}));
    }

    return {
        openGlobe,
        syncSurface,
        get stage() {
            return opened ? 'detail' : 'loading';
        }
    };
})();
