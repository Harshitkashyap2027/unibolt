import test from 'node:test';
import assert from 'node:assert/strict';
import {
    DEMO_MISSIONS,
    getDemoDashboardData,
    isDemoModeUrl,
    evaluateDemoMission,
    advanceDemoState
} from '../js/demo-sandbox.js';

test('isDemoModeUrl detects demo=1 and ignores normal URLs', () => {
    assert.equal(isDemoModeUrl('?demo=1'), true);
    assert.equal(isDemoModeUrl('?track=web&demo=true'), true);
    assert.equal(isDemoModeUrl(''), false);
    assert.equal(isDemoModeUrl('?demo=0'), false);
});

test('getDemoDashboardData provides deterministic non-empty demo metrics', () => {
    const data = getDemoDashboardData();
    assert.equal(data.name, 'Alex Mercer (Demo)');
    assert.ok(data.xp > 0);
    assert.ok(data.notifications.length >= 1);
});

test('evaluateDemoMission validates code accurately for HTML and CSS missions', () => {
    const passBtn = evaluateDemoMission(0, '<button>Go</button>');
    assert.equal(passBtn.passed, true);
    assert.equal(passBtn.xpAwarded, 5);

    const failBtn = evaluateDemoMission(0, '<div>Not a button</div>');
    assert.equal(failBtn.passed, false);
    assert.equal(failBtn.xpAwarded, 0);

    const passStyle = evaluateDemoMission(2, '<style>body{color:#fff;background:#000;}</style>');
    assert.equal(passStyle.passed, true);
});

test('advanceDemoState increments XP and wraps cleanly across demo missions', () => {
    const next = advanceDemoState({ index: DEMO_MISSIONS.length - 1, demoXp: 1250, completedCount: 3 }, 5);
    assert.equal(next.index, 0);
    assert.equal(next.demoXp, 1255);
    assert.equal(next.completedCount, 4);
});
