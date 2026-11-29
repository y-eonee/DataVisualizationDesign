// Personal social jetlag: reads the panel form, starts the flight on the globe and compares rhythms.
(() => {
    const form = document.getElementById('entry-form');
    if (!form) return;
    const field = id => document.getElementById('entry-' + id);
    const result = field('result');
    const error = field('error');
    const day = 1440;
    const wrap = minutes => (minutes % day + day) % day;
    const difference = (from, to) => wrap(to - from + day / 2) - day / 2;
    const ageName = id => SleepNetworkData.definitions[id].name;
    const jobName = code => code ? SleepOccupations.style(code).label : '직업 미기재·기타';
    const clock = value => {
        const minutes = Math.round(wrap(value)) % day;
        return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
    };
    const signed = value => (value > 0 ? '+' : value < 0 ? '−' : '') + Math.abs(Math.round(value)) + '분';
    const bandNames = ['거의 같음', '보통', '큼'];
    const bandOf = shift => Math.abs(shift) < 30 ? 0 : Math.abs(shift) < 60 ? 1 : 2;

    for (const group of SleepNetworkData.definitions) field('age').add(new Option(group.name, group.id));
    const jobs = SleepOccupations.definitions;
    for (const job of [jobs.at(-1), ...jobs.slice(0, -1)]) field('occupation').add(new Option(jobName(job.code), job.code || 'none'));

    // Each time is picked as AM/PM, hour and minute. Ten-minute steps match the survey data.
    const timeIds = ['weekday-bed', 'weekday-wake', 'weekend-bed', 'weekend-wake'];
    const part = (id, name) => field(id).querySelector('[data-part="' + name + '"]');
    for (const id of timeIds) {
        part(id, 'period').add(new Option('오전', '0'));
        part(id, 'period').add(new Option('오후', '12'));
        for (const hour of [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) part(id, 'hour').add(new Option(hour + '시', hour % 12));
        for (let minute = 0; minute < 60; minute += 10) part(id, 'minute').add(new Option(String(minute).padStart(2, '0') + '분', minute));
    }
    // Minutes after midnight, or null while any of the three parts is empty.
    function readTime(id) {
        const [period, hour, minute] = ['period', 'hour', 'minute'].map(name => part(id, name).value);
        return period && hour && minute ? (Number(period) + Number(hour)) * 60 + Number(minute) : null;
    }

    function read() {
        const age = field('age').value, occupation = field('occupation').value;
        const times = timeIds.map(readTime);
        if (age === '' || occupation === '' || times.includes(null)) return {message: '모든 항목을 입력해 주세요.'};
        const [weekdayBed, weekdayWake, weekendBed, weekendWake] = times;
        if (weekdayBed === weekdayWake || weekendBed === weekendWake) return {message: '취침 시각과 기상 시각을 다르게 골라 주세요.'};
        const weekdayDuration = wrap(weekdayWake - weekdayBed), weekendDuration = wrap(weekendWake - weekendBed);
        const weekday = wrap(weekdayBed + weekdayDuration / 2), weekend = wrap(weekendBed + weekendDuration / 2);
        return {location: {age: Number(age), occupation: occupation === 'none' ? '' : occupation, weekday, weekdayWake, weekendWake,
            shift: difference(weekday, weekend), weekdayDuration, weekendDuration}};
    }

    function circularMean(values) {
        const angles = values.map(value => value * Math.PI / 720);
        return wrap(Math.atan2(angles.reduce((s, a) => s + Math.sin(a), 0), angles.reduce((s, a) => s + Math.cos(a), 0)) * 720 / Math.PI);
    }

    // Averages and the most common jetlag band among respondents who recorded both day types.
    function summarize(rows) {
        if (!rows.length) return null;
        // DATA's clock starts at 18:00.
        const weekdays = rows.map(row => wrap(row.weekday + 18 * 60));
        const bands = [0, 0, 0];
        for (const row of rows) bands[bandOf(row.shift)]++;
        const dominant = bands.indexOf(Math.max(...bands));
        return {count: rows.length, weekday: circularMean(weekdays), weekend: circularMean(rows.map((row, i) => weekdays[i] + row.shift)),
            shift: rows.reduce((sum, row) => sum + row.shift, 0) / rows.length, dominant, share: 100 * bands[dominant] / rows.length};
    }

    function element(tag, text, parent) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        parent?.append(node);
        return node;
    }

    function compare(location) {
        const group = SleepNetwork.model.groups[location.age];
        const rows = [...SleepAgeTerrainData.pairedShifts(group, DATA)];
        const sameJob = rows.filter(row => row.person.indices.some(i => SleepOccupations.codeOf(i) === location.occupation));
        const groups = [
            [ageName(location.age) + ' 평균', summarize(rows)],
            [ageName(location.age) + ' · ' + jobName(location.occupation) + ' 평균', summarize(sameJob)]
        ];
        result.replaceChildren();
        element('h4', '내 수면 리듬 비교', result);
        element('p', '내 시차 ' + signed(location.shift) + ' · 유형 ‘' + bandNames[bandOf(location.shift)] + '’', result).className = 'entry-mine';
        const table = element('table', undefined, result);
        const head = element('tr', undefined, element('thead', undefined, table));
        for (const text of ['수면 중간 시각', '평일', '주말', '시차']) element('th', text, head).scope = 'col';
        const body = element('tbody', undefined, table);
        for (const [name, stats] of [['나', {weekday: location.weekday, weekend: location.weekday + location.shift, shift: location.shift}], ...groups]) {
            const row = element('tr', undefined, body);
            element('th', name, row).scope = 'row';
            for (const text of stats ? [clock(stats.weekday), clock(stats.weekend), signed(stats.shift)] : ['—', '—', '—']) element('td', text, row);
        }
        const gap = minutes => Math.round(minutes) === 0 ? '같고' : Math.abs(Math.round(minutes)) + '분 ' + (minutes > 0 ? '늦고' : '빠르고');
        const lastGap = minutes => Math.round(minutes) === 0 ? '같아요' : Math.abs(Math.round(minutes)) + '분 ' + (minutes > 0 ? '늦어요' : '빨라요');
        for (const [name, stats] of groups) {
            if (!stats) {element('p', name + ': 비교할 수 있는 응답자가 없어요.', result); continue;}
            element('p', name + '(' + stats.count.toLocaleString() + '명)보다 수면 중간 시각이 평일은 ' + gap(difference(stats.weekday, location.weekday))
                + ', 주말은 ' + lastGap(difference(stats.weekend, location.weekday + location.shift)) + '. 가장 많은 유형은 ‘'
                + bandNames[stats.dominant] + '’(' + stats.share.toFixed(1) + '%)이에요.' + (stats.count < 30 ? ' 응답자가 적어 참고만 해 주세요.' : ''), result);
        }
        result.hidden = false;
    }

    form.addEventListener('submit', event => {
        event.preventDefault();
        const {location, message} = read();
        error.hidden = !message;
        error.textContent = message || '';
        if (message) {result.hidden = true; return;}
        if (!SleepNetwork.focusPersonalLocation(location)) {
            error.textContent = '이 연령대에는 찾아갈 수면 데이터가 없어요.';
            error.hidden = false;
        }
    });
    form.addEventListener('input', () => {error.hidden = true;});
    addEventListener('sleeppersonal', event => compare(event.detail));
    document.getElementById('personal-edit').addEventListener('click', () => {
        document.getElementById('personal-entry').scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'});
        field('age').focus({preventScroll: true});
    });
})();
