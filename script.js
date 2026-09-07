// ==========================================================================
// Climate Challenge - Köppen Climate Quiz
// Complete Gamified & Persistent Engine
// ==========================================================================

let climateData = [];
let answerMode = 'choice';
let currentQuestion = null;
let chartInstance = null;
let detailChartInstance = null;
let questionStartTime = 0;

// High School Scope Mapping
const highSchoolKoppenMap = {
    'Af': 'Af', 'Am': 'Am', 'Aw': 'Aw', 'As': 'Aw',
    'BWh': 'BW', 'BWk': 'BW', 'BSh': 'BS', 'BSk': 'BS',
    'Cfa': 'Cfa', 'Cfb': 'Cfb', 'Cfc': 'Cfb',
    'Csa': 'Cs', 'Csb': 'Cs', 'Csc': 'Cs',
    'Cwa': 'Cw', 'Cwb': 'Cw', 'Cwc': 'Cw',
    'Dfa': 'Df', 'Dfb': 'Df', 'Dfc': 'Df', 'Dfd': 'Df',
    'Dwa': 'Dw', 'Dwb': 'Dw', 'Dwc': 'Dw', 'Dwd': 'Dw',
    'Dsa': 'Df', 'Dsb': 'Df', 'Dsc': 'Df', 'Dsd': 'Df',
    'ET': 'ET', 'EF': 'EF'
};

const koppenDescriptions = {
    'Af': '熱帯雨林気候',
    'Am': '熱帯モンスーン気候',
    'Aw': 'サバナ気候',
    'BW': '砂漠気候',
    'BS': 'ステップ気候',
    'BWh': '砂漠気候 (高温)',
    'BWk': '砂漠気候 (低温)',
    'BSh': 'ステップ気候 (高温)',
    'BSk': 'ステップ気候 (低温)',
    'Cfa': '温暖湿潤気候',
    'Cfb': '西岸海洋性気候',
    'Cfc': '西岸海洋性気候 (短夏)',
    'Cs': '地中海性気候',
    'Cw': '温暖冬季少雨気候',
    'Csa': '地中海性気候 (高温)',
    'Csb': '地中海性気候 (温和)',
    'Cwa': '温暖冬季少雨気候 (高温)',
    'Cwb': '温暖冬季少雨気候 (温和)',
    'Df': '亜寒帯湿潤気候',
    'Dw': '亜寒帯冬季少雨気候',
    'Dfa': '亜寒帯湿潤気候 (高温)',
    'Dfb': '亜寒帯湿潤気候 (温和)',
    'Dfc': '亜寒帯湿潤気候 (短夏)',
    'Dwa': '亜寒帯冬季少雨気候 (高温)',
    'Dwb': '亜寒帯冬季少雨気候 (温和)',
    'Dwc': '亜寒帯冬季少雨気候 (短夏)',
    'Dsa': '亜寒帯夏乾燥気候',
    'Dsb': '亜寒帯夏乾燥気候',
    'Dsc': '亜寒帯夏乾燥気候',
    'Dsd': '亜寒帯夏乾燥気候 (極寒)',
    'ET': 'ツンドラ気候',
    'EF': '氷雪気候'
};

// ==========================================================================
// 1. Storage Manager (localStorage Persistence)
// ==========================================================================
const STORAGE_KEY = 'koppen_quiz_data_v1';
const STORAGE_BACKUP_KEY = 'koppen_quiz_data_v1_backup';
const APP_VERSION = 'v1.5.1';

const StorageManager = {
    isCorrupted: false,
    data: {
        version: 1,
        lastSeenVersion: '',
        stats: {
            totalAnswered: 0,
            totalCorrect: 0,
            bestSurvivalStreak: 0,
            bestTimeAttackScore: 0,
            weaknessAnswers: 0,
            inputModeStreak: 0,
            expertStreak: 0,
            expertInputStreak: 0,
            clutchStreak: 0,
            fastStreak: 0,
            southernCorrect: 0,
            dailyPerfectCount: 0,
            dailyHistory: {},
            categoryStats: {},
            stationMastery: {}
        },
        unlockedAchievements: [],
        settings: {
            soundEnabled: true,
            scope: 'highschool',
            theme: 'auto'
        }
    },

    init() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                try {
                    const parsed = JSON.parse(raw);
                    if (parsed && typeof parsed === 'object') {
                        this.data = {
                            ...this.data,
                            ...parsed,
                            stats: { ...this.data.stats, ...(parsed.stats || {}) },
                            settings: { ...this.data.settings, ...(parsed.settings || {}) },
                            unlockedAchievements: Array.isArray(parsed.unlockedAchievements) ? parsed.unlockedAchievements : []
                        };
                        // 正常読み込み時：自動バックアップを作成
                        localStorage.setItem(STORAGE_BACKUP_KEY, raw);
                    } else {
                        throw new Error('Parsed data is not an object');
                    }
                } catch (parseErr) {
                    console.error('Storage data corrupted, attempting backup recovery:', parseErr);
                    const backupRaw = localStorage.getItem(STORAGE_BACKUP_KEY);
                    if (backupRaw) {
                        const backupParsed = JSON.parse(backupRaw);
                        this.data = {
                            ...this.data,
                            ...backupParsed,
                            stats: { ...this.data.stats, ...(backupParsed.stats || {}) },
                            settings: { ...this.data.settings, ...(backupParsed.settings || {}) },
                            unlockedAchievements: Array.isArray(backupParsed.unlockedAchievements) ? backupParsed.unlockedAchievements : []
                        };
                        console.log('Successfully recovered data from backup!');
                    } else {
                        this.isCorrupted = true;
                    }
                }
            } else {
                // 初回または別環境。バックアップがあるか確認
                const backupRaw = localStorage.getItem(STORAGE_BACKUP_KEY);
                if (backupRaw) {
                    try {
                        const backupParsed = JSON.parse(backupRaw);
                        this.data = {
                            ...this.data,
                            ...backupParsed,
                            stats: { ...this.data.stats, ...(backupParsed.stats || {}) },
                            settings: { ...this.data.settings, ...(backupParsed.settings || {}) },
                            unlockedAchievements: Array.isArray(backupParsed.unlockedAchievements) ? backupParsed.unlockedAchievements : []
                        };
                        this.save();
                    } catch (e) {
                        this.save();
                    }
                } else {
                    // Migrate legacy keys if they exist
                    const oldScope = localStorage.getItem('quizScope');
                    const oldTheme = localStorage.getItem('quizTheme');
                    if (oldScope) this.data.settings.scope = oldScope;
                    if (oldTheme) this.data.settings.theme = oldTheme;
                    this.save();
                }
            }
        } catch (e) {
            console.error('Failed to initialize StorageManager:', e);
            this.isCorrupted = true;
        }
    },

    save() {
        if (this.isCorrupted) {
            console.warn('Save aborted: storage is marked corrupted to prevent overwriting existing data.');
            return;
        }
        try {
            const raw = JSON.stringify(this.data);
            localStorage.setItem(STORAGE_KEY, raw);
            localStorage.setItem(STORAGE_BACKUP_KEY, raw);
        } catch (e) {
            console.error('Failed to save to localStorage:', e);
        }
    },

    exportBackup() {
        try {
            const exportObj = {
                app: 'KoppenQuiz',
                version: APP_VERSION,
                exportedAt: new Date().toISOString(),
                data: this.data
            };
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObj, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", `koppen_quiz_backup_${new Date().toISOString().slice(0, 10)}.json`);
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
            showToast('💾 バックアップ完了', 'データをJSONファイルとして保存しました', false, 2500);
        } catch (e) {
            console.error('Export failed:', e);
            showToast('❌ エクスポート失敗', 'バックアップの作成に失敗しました', true);
        }
    },

    importBackup(file) {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const parsed = JSON.parse(e.target.result);
                const importData = parsed.data || parsed;
                if (!importData || typeof importData !== 'object') {
                    throw new Error('無効なデータ形式です');
                }
                this.data = {
                    ...this.data,
                    ...importData,
                    stats: { ...this.data.stats, ...(importData.stats || {}) },
                    settings: { ...this.data.settings, ...(importData.settings || {}) },
                    unlockedAchievements: Array.isArray(importData.unlockedAchievements) ? importData.unlockedAchievements : (this.data.unlockedAchievements || [])
                };
                this.isCorrupted = false;
                this.save();
                showToast('✅ 復元完了', 'データを正常に復元しました。反映のため再読み込みします', false, 2000);
                setTimeout(() => location.reload(), 1500);
            } catch (err) {
                console.error('Import failed:', err);
                showToast('❌ 復元エラー', 'ファイルの読み込みに失敗しました: ' + err.message, true);
            }
        };
        reader.readAsText(file);
    },

    recordAnswer(station, country, koppenCode, isCorrect, timeMs) {
        const stats = this.data.stats;
        stats.totalAnswered++;
        if (isCorrect) stats.totalCorrect++;

        // Category stats (store both original and display code)
        if (!stats.categoryStats[koppenCode]) {
            stats.categoryStats[koppenCode] = { total: 0, correct: 0 };
        }
        stats.categoryStats[koppenCode].total++;
        if (isCorrect) stats.categoryStats[koppenCode].correct++;

        // Station mastery
        const stationKey = `${station}_${country}`;
        if (!stats.stationMastery[stationKey]) {
            stats.stationMastery[stationKey] = { total: 0, correct: 0, lastAnswered: Date.now() };
        }
        stats.stationMastery[stationKey].total++;
        if (isCorrect) stats.stationMastery[stationKey].correct++;
        stats.stationMastery[stationKey].lastAnswered = Date.now();

        this.save();
    },

    updateSurvivalStreak(streak) {
        if (streak > (this.data.stats.bestSurvivalStreak || 0)) {
            this.data.stats.bestSurvivalStreak = streak;
            this.save();
            return true;
        }
        return false;
    },

    updateTimeAttackScore(score) {
        if (score > (this.data.stats.bestTimeAttackScore || 0)) {
            this.data.stats.bestTimeAttackScore = score;
            this.save();
            return true;
        }
        return false;
    },

    recordDailyResult(dateStr, score, total, answers) {
        if (!this.data.stats.dailyHistory) this.data.stats.dailyHistory = {};
        this.data.stats.dailyHistory[dateStr] = {
            completed: true,
            score,
            total,
            answers,
            timestamp: Date.now()
        };
        this.save();
    },

    isAchievementUnlocked(id) {
        return this.data.unlockedAchievements.some(a => a.id === id || a === id);
    },

    unlockAchievement(id) {
        if (this.isAchievementUnlocked(id)) return false;
        this.data.unlockedAchievements.push({
            id,
            unlockedAt: Date.now()
        });
        this.save();
        return true;
    },

    resetAllData() {
        const theme = this.data.settings.theme;
        const scope = this.data.settings.scope;
        const sound = this.data.settings.soundEnabled;
        
        this.data = {
            version: 1,
            lastSeenVersion: APP_VERSION,
            stats: {
                totalAnswered: 0,
                totalCorrect: 0,
                bestSurvivalStreak: 0,
                bestTimeAttackScore: 0,
                weaknessAnswers: 0,
                inputModeStreak: 0,
                expertStreak: 0,
                expertInputStreak: 0,
                clutchStreak: 0,
                fastStreak: 0,
                southernCorrect: 0,
                dailyPerfectCount: 0,
                dailyHistory: {},
                categoryStats: {},
                stationMastery: {}
            },
            unlockedAchievements: [],
            settings: {
                soundEnabled: sound,
                scope: scope,
                theme: theme
            }
        };
        this.save();
    }
};

// ==========================================================================
// 2. Sound Effects Engine (Web Audio API Synthesizer)
// ==========================================================================
const SoundManager = {
    ctx: null,

    init() {
        if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
    },

    playTone(freq, duration, type = 'sine', gainVal = 0.15) {
        if (!StorageManager.data.settings.soundEnabled) return;
        this.init();
        if (!this.ctx) return;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }

        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
            
            gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);

            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.start();
            osc.stop(this.ctx.currentTime + duration);
        } catch (e) {
            // Ignore audio context errors
        }
    },

    playCorrect() {
        this.playTone(523.25, 0.1, 'sine', 0.15); // C5
        setTimeout(() => this.playTone(659.25, 0.12, 'sine', 0.18), 80); // E5
        setTimeout(() => this.playTone(783.99, 0.25, 'sine', 0.2), 160); // G5
    },

    playWrong() {
        this.playTone(329.63, 0.15, 'triangle', 0.2); // E4
        setTimeout(() => this.playTone(277.18, 0.3, 'triangle', 0.22), 120); // C#4
    },

    playAchievement() {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((note, i) => {
            setTimeout(() => this.playTone(note, 0.2, 'sine', 0.2), i * 90);
        });
    },

    playBonus() {
        this.playTone(880, 0.08, 'sine', 0.15);
        setTimeout(() => this.playTone(1174.66, 0.15, 'sine', 0.15), 70);
    },

    playTimeUp() {
        this.playTone(440, 0.2, 'sawtooth', 0.2);
        setTimeout(() => this.playTone(349.23, 0.4, 'sawtooth', 0.2), 180);
    },

    playPenalty() {
        this.playTone(240, 0.12, 'sawtooth', 0.25);
        setTimeout(() => this.playTone(180, 0.25, 'sawtooth', 0.3), 100);
    }
};

// ==========================================================================
// 3. Achievements Definition & Manager (50 Achievements: 20 Normal + 30 Secret)
// ==========================================================================
const ACHIEVEMENTS = [
    // --- 🏅 通常実績 (20種) ---
    { id: 'FIRST_STEP', name: 'はじめの一歩', desc: '初めて気候区分を正解する', icon: 'flag' },
    { id: 'PERFECT_5', name: '5連勝達成', desc: 'いずれかのモードで5問連続正解する', icon: 'workspace_premium' },
    { id: 'STREAK_10', name: 'ゾーン突入', desc: 'サバイバルモードで10問連続正解する', icon: 'local_fire_department' },
    { id: 'STREAK_20', name: 'ケッペンの化身', desc: 'サバイバルモードで20問連続正解する', icon: 'psychology' },
    { id: 'SPEED_DEMON', name: '電光石火', desc: '5秒以内に正解する', icon: 'bolt' },
    { id: 'LIGHTNING_FAST', name: '神速の判断', desc: '3秒以内に正解する', icon: 'flash_on' },
    { id: 'ALL_TROPICAL', name: '熱帯マスター', desc: '熱帯（Af, Am, Aw）の全区分を正解する', icon: 'sunny' },
    { id: 'ALL_ARID', name: '乾燥帯マスター', desc: '乾燥帯（BW, BS）の全区分を正解する', icon: 'wb_twilight' },
    { id: 'ALL_TEMPERATE', name: '温帯マスター', desc: '温帯（Cfa, Cfb, Cs, Cw等）の全区分を正解する', icon: 'eco' },
    { id: 'ALL_CONTINENTAL', name: '亜寒帯マスター', desc: '亜寒帯（Df, Dw等）の全区分を正解する', icon: 'ac_unit' },
    { id: 'ALL_POLAR', name: '寒帯マスター', desc: '寒帯（ET, EF）の全区分を正解する', icon: 'severe_cold' },
    { id: 'MASTER', name: '高校地理マスター', desc: '高校範囲の主要全13区分を制覇する', icon: 'school' },
    { id: 'DAILY_CLEAR', name: '日課の達成', desc: 'デイリーチャレンジを1回クリアする', icon: 'event_available' },
    { id: 'DAILY_PERFECT', name: 'パーフェクトデイ', desc: 'デイリーチャレンジで5問全問正解する', icon: 'stars' },
    { id: 'TIME_ATTACK_10', name: 'スピードスター', desc: 'タイムアタックで10問以上正解する', icon: 'timer' },
    { id: 'TIME_ATTACK_20', name: 'クロノス', desc: 'タイムアタックで20問以上正解する', icon: 'hourglass_bottom' },
    { id: 'COLLECTOR_10', name: '見習い探検家', desc: '図鑑に10地点を登録する', icon: 'explore' },
    { id: 'COLLECTOR_50', name: '世界探訪者', desc: '図鑑に50地点を登録する', icon: 'travel_explore' },
    { id: 'WEAKNESS_CONQUEROR', name: '弱点克服', desc: '苦手特訓モードで累計5問正解する', icon: 'my_location' },
    { id: 'INPUT_MASTER', name: '記述の達人', desc: '入力式モードで3問連続正解する', icon: 'edit_note' },

    // --- 🔒 難関シークレット隠し実績 (30種) ---
    { id: 'SECRET_SURVIVAL_30', name: '不滅の気候探求者', desc: 'サバイバルモードで30問連続正解を達成する', icon: 'local_fire_department', secret: true, hint: 'サバイバルで未知の領域へ踏み込め' },
    { id: 'SECRET_SURVIVAL_50', name: '歩く気候辞典', desc: 'サバイバルモードで50問連続正解を達成する', icon: 'diamond', secret: true, hint: 'サバイバル50連勝の神域に到達せよ' },
    { id: 'SECRET_SURVIVAL_CLUTCH', name: '起死回生', desc: 'サバイバルで残りライフ1の状態から10問連続正解する', icon: 'favorite', secret: true, hint: '絶体絶命のピンチから驚異の粘りを見せよ' },
    { id: 'SECRET_TIME_25', name: '光速の鑑定士', desc: 'タイムアタックで25問以上正解する', icon: 'speed', secret: true, hint: 'タイムアタックで限界を突破せよ' },
    { id: 'SECRET_TIME_HOARDER', name: '時間を統べる者', desc: 'タイムアタック中にボーナスを蓄積し残り時間75秒以上を記録する', icon: 'more_time', secret: true, hint: 'タイムアタックで時間を限界以上に蓄積せよ' },
    { id: 'SECRET_INSTANT_1S', name: 'コンマ秒の神業', desc: '雨温図を見て1.5秒以内に正解する', icon: 'flash_on', secret: true, hint: '一瞬の直感で正解を掴み取れ' },
    { id: 'SECRET_LIGHTNING_STREAK', name: '疾風怒濤', desc: '3秒以内での正解を5問連続で達成する', icon: 'electric_bolt', secret: true, hint: '連続で超高速解答を叩き込め' },
    { id: 'SECRET_INPUT_10', name: '気候コードの達人', desc: '入力式（記述式）モードで10問連続正解する', icon: 'keyboard', secret: true, hint: '記述式でミスなく打ち続けよ' },
    { id: 'SECRET_EXTREME_COLD', name: '絶対零度の覇者', desc: '最寒月平均気温が-40℃以下の極寒地点（オイミャコン・TOMPO等）を正解する', icon: 'ac_unit', secret: true, hint: '地球上で最も過酷な凍土の地を言い当てよ' },
    { id: 'SECRET_EXTREME_HEAT', name: '灼熱の支配者', desc: '年平均気温が29℃以上または最暖月38℃以上の超高温地点（デスバレー・ダロル等）を正解する', icon: 'local_fire_department', secret: true, hint: '地球上で最も過酷な灼熱の地を言い当てよ' },
    { id: 'SECRET_EXTREME_RAIN', name: '豪雨の聖地', desc: '年降水量が5,000mm以上の超多雨地点（チェラプンジ等）を正解する', icon: 'flood', secret: true, hint: '年間5000ミリ以上の豪雨地帯を言い当てよ' },
    { id: 'SECRET_EXTREME_DRY', name: 'アタカマの奇跡', desc: '年降水量が20mm以下の極限乾燥地点（アドラル等）を正解する', icon: 'filter_drama', secret: true, hint: '雨の降らない極限の乾いた大地を言い当てよ' },
    { id: 'SECRET_ETERNAL_SPRING', name: '常春の高原都市', desc: '年較差が3.5℃未満の熱帯高山都市（ヌワラエリヤ・キト等）を正解する', icon: 'filter_vintage', secret: true, hint: '年中春のような赤道直下の高原都市を言い当てよ' },
    { id: 'SECRET_SOUTHERN_CROSS', name: '南十字星の導き', desc: '南半球（7月が冬・1月が夏）の地点を累計15問正解する', icon: 'explore_nearby', secret: true, hint: '季節が逆転する南半球の大地を巡れ' },
    { id: 'SECRET_COLLECTOR_100', name: '世界地図の開拓者', desc: '図鑑に100地点以上を登録する', icon: 'map', secret: true, hint: '図鑑の踏破地点を100に伸ばせ' },
    { id: 'SECRET_COLLECTOR_300', name: '大気圏の探検家', desc: '図鑑に300地点以上を登録する', icon: 'public', secret: true, hint: '図鑑の踏破地点を300に伸ばせ' },
    { id: 'SECRET_COLLECTOR_500', name: '生ける気候アトラス', desc: '図鑑に500地点以上を登録する', icon: 'auto_stories', secret: true, hint: '500地点の膨大なデータを制覇せよ' },
    { id: 'SECRET_EXPERT_STREAK', name: '専門28区分の求道者', desc: '出題範囲「専門28区分」モードで15問連続正解する', icon: 'psychology_alt', secret: true, hint: '高校範囲を超えた専門区分の連続正解に挑め' },
    { id: 'SECRET_DAILY_MASTER', name: '継続の王者', desc: 'デイリーチャレンジで累計3回パーフェクト（全問正解）を達成する', icon: 'military_tech', secret: true, hint: '日々のデイリーでパーフェクトを重ねよ' },
    { id: 'SECRET_TOTAL_CORRECT_100', name: '気候学の権威', desc: '全モード通算で100問正解を達成する', icon: 'workspace_premium', secret: true, hint: 'クイズを重ねて通算100問の正解を積み上げよ' },

    // --- 🎓 専門28区分限定 シークレット実績 (新規10種: 21〜30) ---
    { id: 'SECRET_EXPERT_CLASS_D', name: '極寒の第四文字『d』', desc: '最寒月平均気温-38℃以下の極寒区分（Dfd, Dwd, Dsd のいずれか）を正解する', icon: 'severe_cold', secret: true, hint: '最も過酷な極寒タイガの地を見抜け' },
    { id: 'SECRET_EXPERT_HK_BORDER', name: '年平均18℃の分水嶺', desc: '専門区分で乾燥帯の高温型（BWh/BSh）と低温型（BWk/BSk）を両方正解する', icon: 'thermostat', secret: true, hint: '乾燥帯を分かつ18度の境界線を跨げ' },
    { id: 'SECRET_EXPERT_DS_CLIMATE', name: '幻のサマー・ドライ', desc: '高校地理ではDfに統合される亜寒帯夏乾燥気候（Dsa, Dsb, Dsc, Dsd のいずれか）を正解する', icon: 'water_drop', secret: true, hint: '夏に乾く幻の亜寒帯を見つけ出せ' },
    { id: 'SECRET_EXPERT_COOL_SUMMER', name: '白夜の短夏『c』', desc: '10℃以上の月が3ヶ月以下の短夏冷涼気候（Cfc, Dfc, Dwc, Dsc のいずれか）を正解する', icon: 'wb_cloudy', secret: true, hint: '短く冷涼な夏をもつ極北・パタゴニアの地を解き明かせ' },
    { id: 'SECRET_EXPERT_RARE_CSC', name: '孤高の高地地中海', desc: '全世界でも極めて希少な高地地中海性気候（Csc）を正解する', icon: 'landscape', secret: true, hint: '世界でわずか数地点しか存在しない奇跡の高冷地中海性気候を射止めよ' },
    { id: 'SECRET_EXPERT_TEMPERATE_ALL', name: '温帯カルテット', desc: '温帯の細分4区分（Cfa, Cfb, Csa, Csb）をすべて正解する', icon: 'forest', secret: true, hint: '温帯の多彩な4つの顔をすべて揃えよ' },
    { id: 'SECRET_EXPERT_TAIGA_MASTER', name: 'タイガの全変種', desc: '亜寒帯の主要6区分（Dfa, Dfb, Dfc, Dwa, Dwb, Dwc）をすべて正解する', icon: 'park', secret: true, hint: '湿潤と冬乾燥、北方針葉樹林の6変種を制覇せよ' },
    { id: 'SECRET_EXPERT_INPUT_5', name: 'フルコード・タイピスト', desc: '専門区分かつ入力式モードで、3文字コードを5問連続で正解する', icon: 'keyboard', secret: true, hint: '専門区分で雨温図から直接記号を打ち込み続けよ' },
    { id: 'SECRET_EXPERT_SURVIVAL_20', name: '気候学者の生還', desc: '出題範囲「専門28区分」のサバイバルモードで20問連続正解を達成する', icon: 'psychology', secret: true, hint: '紛らわしい28区分の猛攻を生き残れ' },
    { id: 'SECRET_EXPERT_FULL_28', name: 'ケッペン完全解読', desc: '収録されている専門28区分のすべての気候区分を最低1回ずつ正解する', icon: 'military_tech', secret: true, hint: '28区分すべてのデータを踏破せよ' }
];

const AchievementManager = {
    check(triggerType, payload = {}) {
        const stats = StorageManager.data.stats;
        const catStats = stats.categoryStats || {};
        const mastery = stats.stationMastery || {};
        
        // Total milestones
        if (stats.totalCorrect >= 1) this.grant('FIRST_STEP');
        if (stats.totalCorrect >= 100) this.grant('SECRET_TOTAL_CORRECT_100');

        // Streaks
        if (payload.streak >= 5) this.grant('PERFECT_5');
        if (GameState.mode === 'survival') {
            if (GameState.survivalStreak >= 10) this.grant('STREAK_10');
            if (GameState.survivalStreak >= 20) this.grant('STREAK_20');
            if (GameState.survivalStreak >= 30) this.grant('SECRET_SURVIVAL_30');
            if (GameState.survivalStreak >= 50) this.grant('SECRET_SURVIVAL_50');

            if (GameState.survivalLives === 1 && payload.isCorrect) {
                stats.clutchStreak = (stats.clutchStreak || 0) + 1;
                if (stats.clutchStreak >= 10) this.grant('SECRET_SURVIVAL_CLUTCH');
            } else if (GameState.survivalLives > 1) {
                stats.clutchStreak = 0;
            }
        }

        // Speed & Lightning streaks
        if (payload.isCorrect && payload.timeMs) {
            if (payload.timeMs <= 5000) this.grant('SPEED_DEMON');
            if (payload.timeMs <= 3000) this.grant('LIGHTNING_FAST');
            if (payload.timeMs <= 1500) this.grant('SECRET_INSTANT_1S');

            if (payload.timeMs <= 3000) {
                stats.fastStreak = (stats.fastStreak || 0) + 1;
                if (stats.fastStreak >= 5) this.grant('SECRET_LIGHTNING_STREAK');
            } else {
                stats.fastStreak = 0;
            }
        } else if (!payload.isCorrect) {
            stats.fastStreak = 0;
        }

        // Specialized scope streak & specialized-specific triggers
        const isSpecialized = StorageManager.data.settings.scope === 'specialized';
        if (isSpecialized && payload.isCorrect) {
            stats.expertStreak = (stats.expertStreak || 0) + 1;
            if (stats.expertStreak >= 15) this.grant('SECRET_EXPERT_STREAK');

            if (GameState.mode === 'survival' && GameState.survivalStreak >= 20) {
                this.grant('SECRET_EXPERT_SURVIVAL_20');
            }

            if (answerMode === 'input') {
                stats.expertInputStreak = (stats.expertInputStreak || 0) + 1;
                if (stats.expertInputStreak >= 5) this.grant('SECRET_EXPERT_INPUT_5');
            }

            const rawKoppen = payload.stationData ? payload.stationData.koppen : (currentQuestion ? currentQuestion.koppen : '');
            if (rawKoppen) {
                // Class D 極寒
                if (['Dfd', 'Dwd', 'Dsd'].includes(rawKoppen)) {
                    this.grant('SECRET_EXPERT_CLASS_D');
                }
                // Ds 夏乾燥
                if (['Dsa', 'Dsb', 'Dsc', 'Dsd'].includes(rawKoppen)) {
                    this.grant('SECRET_EXPERT_DS_CLIMATE');
                }
                // 短夏型 'c'
                if (['Cfc', 'Dfc', 'Dwc', 'Dsc'].includes(rawKoppen)) {
                    this.grant('SECRET_EXPERT_COOL_SUMMER');
                }
                // 希少 Csc
                if (rawKoppen === 'Csc') {
                    this.grant('SECRET_EXPERT_RARE_CSC');
                }
            }
        } else if (!payload.isCorrect) {
            stats.expertStreak = 0;
            stats.expertInputStreak = 0;
        }

        // Climate group achievements
        const hasCorrectCat = (cat) => (catStats[cat] && catStats[cat].correct > 0);

        // Specialized h/k border check
        if ((hasCorrectCat('BWh') || hasCorrectCat('BSh')) && (hasCorrectCat('BWk') || hasCorrectCat('BSk'))) {
            this.grant('SECRET_EXPERT_HK_BORDER');
        }

        // Temperate Quartet: Cfa, Cfb, Csa, Csb
        if (hasCorrectCat('Cfa') && hasCorrectCat('Cfb') && hasCorrectCat('Csa') && hasCorrectCat('Csb')) {
            this.grant('SECRET_EXPERT_TEMPERATE_ALL');
        }

        // Taiga 6 variants: Dfa, Dfb, Dfc, Dwa, Dwb, Dwc
        if (['Dfa', 'Dfb', 'Dfc', 'Dwa', 'Dwb', 'Dwc'].every(c => hasCorrectCat(c))) {
            this.grant('SECRET_EXPERT_TAIGA_MASTER');
        }

        // Full 28 categories
        const all28Categories = [
            'Af', 'Am', 'Aw', 'BSh', 'BSk', 'BWh', 'BWk', 
            'Cfa', 'Cfb', 'Cfc', 'Csa', 'Csb', 'Csc', 'Cwa', 'Cwb', 
            'Dfa', 'Dfb', 'Dfc', 'Dfd', 'Dsa', 'Dsb', 'Dsc', 'Dsd', 
            'Dwa', 'Dwb', 'Dwc', 'Dwd', 'ET'
        ];
        if (all28Categories.every(c => hasCorrectCat(c))) {
            this.grant('SECRET_EXPERT_FULL_28');
        }
        
        // Tropical: Af, Am, Aw
        if (hasCorrectCat('Af') && hasCorrectCat('Am') && hasCorrectCat('Aw')) {
            this.grant('ALL_TROPICAL');
        }

        // Arid: BW, BS (or BWh/BWk/BSh/BSk)
        if ((hasCorrectCat('BW') || hasCorrectCat('BWh') || hasCorrectCat('BWk')) &&
            (hasCorrectCat('BS') || hasCorrectCat('BSh') || hasCorrectCat('BSk'))) {
            this.grant('ALL_ARID');
        }

        // Temperate: Cfa, Cfb, Cs (or Csa/Csb), Cw (or Cwa/Cwb)
        if (hasCorrectCat('Cfa') && hasCorrectCat('Cfb') &&
            (hasCorrectCat('Cs') || hasCorrectCat('Csa') || hasCorrectCat('Csb')) &&
            (hasCorrectCat('Cw') || hasCorrectCat('Cwa') || hasCorrectCat('Cwb'))) {
            this.grant('ALL_TEMPERATE');
        }

        // Continental: Df (or Dfa/Dfb/Dfc), Dw (or Dwa/Dwb/Dwc)
        if ((hasCorrectCat('Df') || hasCorrectCat('Dfa') || hasCorrectCat('Dfb') || hasCorrectCat('Dfc')) &&
            (hasCorrectCat('Dw') || hasCorrectCat('Dwa') || hasCorrectCat('Dwb') || hasCorrectCat('Dwc'))) {
            this.grant('ALL_CONTINENTAL');
        }

        // Polar: ET, EF
        if (hasCorrectCat('ET') && hasCorrectCat('EF')) {
            this.grant('ALL_POLAR');
        }

        // MASTER (High School all 13 types)
        const hsTypes = ['Af', 'Am', 'Aw', 'BW', 'BS', 'Cfa', 'Cfb', 'Cs', 'Cw', 'Df', 'Dw', 'ET', 'EF'];
        const allHsAchieved = hsTypes.every(t => {
            if (hasCorrectCat(t)) return true;
            // check specialized subtypes mapping
            return Object.keys(catStats).some(code => highSchoolKoppenMap[code] === t && catStats[code].correct > 0);
        });
        if (allHsAchieved) this.grant('MASTER');

        // Collector milestones
        const masteredStationCount = Object.values(mastery).filter(m => m.correct > 0).length;
        if (masteredStationCount >= 10) this.grant('COLLECTOR_10');
        if (masteredStationCount >= 50) this.grant('COLLECTOR_50');
        if (masteredStationCount >= 100) this.grant('SECRET_COLLECTOR_100');
        if (masteredStationCount >= 300) this.grant('SECRET_COLLECTOR_300');
        if (masteredStationCount >= 500) this.grant('SECRET_COLLECTOR_500');

        // Weakness Mode answers
        if (stats.weaknessAnswers >= 5) this.grant('WEAKNESS_CONQUEROR');

        // Input mode streak
        if (stats.inputModeStreak >= 3) this.grant('INPUT_MASTER');
        if (stats.inputModeStreak >= 10) this.grant('SECRET_INPUT_10');

        // Extreme / Geographic Stations Achievements
        if (payload.isCorrect && payload.stationData) {
            const st = payload.stationData;
            const temps = (st.temperature || []).map(Number);
            const precips = (st.precipitation || []).map(Number);
            if (temps.length === 12 && precips.length === 12) {
                const minT = Math.min(...temps);
                const maxT = Math.max(...temps);
                const meanT = temps.reduce((a, b) => a + b, 0) / 12;
                const annP = precips.reduce((a, b) => a + b, 0);

                if (minT <= -40) this.grant('SECRET_EXTREME_COLD');
                if (meanT >= 29 || maxT >= 38) this.grant('SECRET_EXTREME_HEAT');
                if (annP >= 5000) this.grant('SECRET_EXTREME_RAIN');
                if (annP <= 20) this.grant('SECRET_EXTREME_DRY');
                if ((maxT - minT <= 3.5) && meanT >= 10 && meanT <= 22) this.grant('SECRET_ETERNAL_SPRING');

                const h1 = temps.slice(3, 9).reduce((a, b) => a + b, 0);
                const h2 = temps.slice(0, 3).concat(temps.slice(9, 12)).reduce((a, b) => a + b, 0);
                if (h2 > h1) {
                    stats.southernCorrect = (stats.southernCorrect || 0) + 1;
                    if (stats.southernCorrect >= 15) this.grant('SECRET_SOUTHERN_CROSS');
                }
            }
        }

        // Time attack score & bonus time hoarder
        if (GameState.mode === 'timeattack') {
            if (GameState.taTimeRemaining >= 75.0) this.grant('SECRET_TIME_HOARDER');
        }
        if (triggerType === 'timeattack_finish') {
            if (payload.score >= 10) this.grant('TIME_ATTACK_10');
            if (payload.score >= 20) this.grant('TIME_ATTACK_20');
            if (payload.score >= 25) this.grant('SECRET_TIME_25');
        }

        // Daily results
        if (triggerType === 'daily_finish') {
            this.grant('DAILY_CLEAR');
            if (payload.score === 5) {
                this.grant('DAILY_PERFECT');
                stats.dailyPerfectCount = (stats.dailyPerfectCount || 0) + 1;
                if (stats.dailyPerfectCount >= 3) this.grant('SECRET_DAILY_MASTER');
            }
        }

        this.updateBadgeCounter();
    },

    grant(id) {
        if (StorageManager.unlockAchievement(id)) {
            const def = ACHIEVEMENTS.find(a => a.id === id);
            if (def) {
                this.showAchievementPopup(def);
                SoundManager.playAchievement();
            }
        }
    },

    showAchievementPopup(def) {
        const container = document.getElementById('achievement-toast-container') || document.body;
        const isSecret = !!def.secret;

        const banner = document.createElement('div');
        banner.className = `achievement-banner-toast ${isSecret ? 'secret-banner' : ''}`;
        banner.innerHTML = `
            <div class="achievement-banner-icon">
                <span class="material-symbols-rounded">${def.icon || 'military_tech'}</span>
            </div>
            <div class="achievement-banner-body">
                <div class="achievement-banner-tag">
                    <span class="material-symbols-rounded">${isSecret ? 'auto_awesome' : 'emoji_events'}</span>
                    <span>${isSecret ? 'シークレット実績解除！' : '実績解除！'}</span>
                </div>
                <div class="achievement-banner-title">${def.name}</div>
                <div class="achievement-banner-desc">${def.desc}</div>
            </div>
            <button class="achievement-banner-close" aria-label="閉じる">
                <span class="material-symbols-rounded">close</span>
            </button>
        `;

        const closeBtn = banner.querySelector('.achievement-banner-close');
        let autoDismissTimer = null;

        const dismiss = () => {
            if (banner.classList.contains('dismissing')) return;
            banner.classList.add('dismissing');
            setTimeout(() => banner.remove(), 350);
        };

        if (closeBtn) {
            closeBtn.onclick = (e) => {
                e.stopPropagation();
                dismiss();
            };
        }

        banner.onclick = () => {
            UIRenderer.openAchievementsModal();
            dismiss();
        };

        // Auto dismiss after 5.5s, pause on hover
        autoDismissTimer = setTimeout(dismiss, 5500);

        banner.onmouseenter = () => {
            if (autoDismissTimer) clearTimeout(autoDismissTimer);
        };
        banner.onmouseleave = () => {
            autoDismissTimer = setTimeout(dismiss, 3000);
        };

        container.appendChild(banner);
    },

    updateBadgeCounter() {
        const counterEl = document.getElementById('achievement-badge-counter');
        if (!counterEl) return;
        const total = ACHIEVEMENTS.length;
        const unlocked = StorageManager.data.unlockedAchievements.length;
        counterEl.textContent = unlocked;
        counterEl.classList.toggle('hidden', unlocked === 0);
    }
};

// ==========================================================================
// 4. Game State & Modes Control
// ==========================================================================
const GameState = {
    mode: 'normal', // 'normal' | 'survival' | 'timeattack' | 'weakness' | 'daily'
    currentStreak: 0,
    
    // Survival Mode
    survivalLives: 3,
    survivalStreak: 0,

    // Time Attack Mode
    taTimeRemaining: 60.0,
    taTimerInterval: null,
    taStarted: false,
    taScore: 0,
    taTotal: 0,
    taBonusPending: 0,
    taWrongStreak: 0,

    // Daily Mode
    dailyDateStr: '',
    dailyQuestions: [],
    dailyIndex: 0,
    dailyAnswers: [],

    init() {
        this.dailyDateStr = getTodayDateString();
    },

    setMode(newMode) {
        if (this.mode === newMode) return;
        
        // Stop any running timer
        if (this.taTimerInterval) {
            clearInterval(this.taTimerInterval);
            this.taTimerInterval = null;
        }
        this.taStarted = false;

        this.mode = newMode;

        // Update tabs active class
        document.querySelectorAll('.game-mode-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.mode === newMode);
        });

        // Initialize state for the chosen mode
        if (newMode === 'survival') {
            this.survivalLives = 3;
            this.survivalStreak = 0;
        } else if (newMode === 'timeattack') {
            this.taTimeRemaining = 60.0;
            this.taScore = 0;
            this.taTotal = 0;
            this.taStarted = false;
            this.taWrongStreak = 0;
            // Timer starts only after first question is answered correctly
        } else if (newMode === 'daily') {
            this.setupDailyMode();
        }

        UIRenderer.updateHUD();
        nextQuestion();
    },

    startTATimer() {
        if (this.taTimerInterval) clearInterval(this.taTimerInterval);
        const startTime = Date.now();
        let lastTick = startTime;

        this.taTimerInterval = setInterval(() => {
            const now = Date.now();
            const delta = (now - lastTick) / 1000;
            lastTick = now;

            this.taTimeRemaining -= delta;

            if (this.taTimeRemaining <= 0) {
                this.taTimeRemaining = 0;
                clearInterval(this.taTimerInterval);
                this.taTimerInterval = null;
                this.finishTimeAttack();
            }

            UIRenderer.updateHUD();
        }, 100);
    },

    setupDailyMode() {
        this.dailyDateStr = getTodayDateString();
        const history = StorageManager.data.stats.dailyHistory || {};
        
        if (history[this.dailyDateStr] && history[this.dailyDateStr].completed) {
            // Already completed today - prevent any replay
            this.dailyAnswers = history[this.dailyDateStr].answers || [];
            this.dailyIndex = 5;
            this.dailyQuestions = [];
            UIRenderer.showDailyResultModal(history[this.dailyDateStr]);
            return false;
        }

        // Generate 5 deterministic questions based on date
        const seed = hashString(this.dailyDateStr);
        const rng = mulberry32(seed);
        
        // Pick 5 distinct questions
        const shuffled = [...climateData].sort(() => rng() - 0.5);
        this.dailyQuestions = shuffled.slice(0, 5);
        this.dailyIndex = 0;
        this.dailyAnswers = [];
        return true;
    },

    finishSurvival() {
        const streak = this.survivalStreak;
        const isNewRecord = StorageManager.updateSurvivalStreak(streak);
        SoundManager.playTimeUp();
        UIRenderer.showSurvivalResultModal(streak, isNewRecord);
    },

    finishTimeAttack() {
        const score = this.taScore;
        const total = this.taTotal;
        const isNewRecord = StorageManager.updateTimeAttackScore(score);
        AchievementManager.check('timeattack_finish', { score, total });
        SoundManager.playTimeUp();
        UIRenderer.showTimeAttackResultModal(score, total, isNewRecord);
    },

    finishDaily() {
        const score = this.dailyAnswers.filter(Boolean).length;
        StorageManager.recordDailyResult(this.dailyDateStr, score, 5, this.dailyAnswers);
        AchievementManager.check('daily_finish', { score, total: 5 });
        SoundManager.playAchievement();
        UIRenderer.showDailyResultModal({ score, total: 5, answers: this.dailyAnswers, date: this.dailyDateStr });
    }
};

// ==========================================================================
// 5. Question Selection Algorithms
// ==========================================================================
function selectNextQuestion() {
    if (!climateData || climateData.length === 0) return null;

    if (GameState.mode === 'daily') {
        if (GameState.dailyIndex < GameState.dailyQuestions.length) {
            return GameState.dailyQuestions[GameState.dailyIndex];
        }
        return climateData[0];
    }

    if (GameState.mode === 'weakness') {
        // Weakness sampling: Calculate weights based on incorrect rates
        const stats = StorageManager.data.stats;
        const catStats = stats.categoryStats || {};
        const mastery = stats.stationMastery || {};

        // Give weight to each station
        const weights = climateData.map(item => {
            let weight = 1.0;
            const cat = item.koppen;
            const cStat = catStats[cat];
            
            if (cStat && cStat.total > 0) {
                const incorrectRate = 1 - (cStat.correct / cStat.total);
                weight += incorrectRate * 5; // boost low accuracy categories
            }

            const stationKey = `${item.station}_${item.country}`;
            const sStat = mastery[stationKey];
            if (sStat) {
                if (sStat.correct === 0 && sStat.total > 0) {
                    weight += 10; // definitely retry missed stations
                } else if (sStat.total > 0) {
                    weight += (1 - sStat.correct / sStat.total) * 6;
                }
            } else {
                weight += 2; // explore unattempted stations
            }

            return weight;
        });

        // Weighted random selection
        const totalWeight = weights.reduce((a, b) => a + b, 0);
        let randomVal = Math.random() * totalWeight;
        for (let i = 0; i < climateData.length; i++) {
            if (randomVal < weights[i]) {
                return climateData[i];
            }
            randomVal -= weights[i];
        }
    }

    // Default uniform random
    const randomIndex = Math.floor(Math.random() * climateData.length);
    return climateData[randomIndex];
}

// ==========================================================================
// 6. Main Flow Functions
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    StorageManager.init();
    GameState.init();

    // Initialize UI settings values
    const scopeSelect = document.getElementById('scope-select');
    if (scopeSelect) scopeSelect.value = StorageManager.data.settings.scope;

    const themeSelect = document.getElementById('theme-select');
    if (themeSelect) {
        themeSelect.value = StorageManager.data.settings.theme;
        themeSelect.addEventListener('change', (e) => setTheme(e.target.value));
    }

    const soundSelect = document.getElementById('sound-select');
    if (soundSelect) {
        soundSelect.value = StorageManager.data.settings.soundEnabled ? 'on' : 'off';
    }

    applyTheme(StorageManager.data.settings.theme);
    AchievementManager.updateBadgeCounter();
    checkAppVersionNotification();

    // Event Listeners
    document.getElementById('btn-hint').addEventListener('click', showHint);
    document.getElementById('btn-next').addEventListener('click', () => {
        if (GameState.mode === 'daily' && GameState.dailyIndex >= 5) {
            GameState.finishDaily();
        } else {
            nextQuestion();
        }
    });

    document.getElementById('btn-submit-answer').addEventListener('click', submitInputAnswer);
    document.getElementById('answer-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') submitInputAnswer();
    });

    // Game Mode Tabs Click Handlers
    document.querySelectorAll('.game-mode-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            GameState.setMode(tab.dataset.mode);
        });
    });

    // Top Navigation Modal Openers
    document.getElementById('nav-btn-collection').addEventListener('click', () => UIRenderer.openCollectionModal());
    document.getElementById('nav-btn-analytics').addEventListener('click', () => UIRenderer.openAnalyticsModal());
    document.getElementById('nav-btn-achievements').addEventListener('click', () => UIRenderer.openAchievementsModal());

    // Close settings dropdown on outer click
    document.addEventListener('click', (e) => {
        const trigger = document.querySelector('.settings-trigger');
        const dropdown = document.getElementById('settings-dropdown');
        if (trigger && dropdown && !trigger.contains(e.target) && !dropdown.classList.contains('hidden')) {
            dropdown.classList.add('hidden');
        }
    });

    // Handle ESC key to close open modals
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.modal-overlay:not(.hidden)').forEach(modal => {
                modal.classList.add('hidden');
            });
        }
    });

    // Listen for OS theme changes in 'auto' mode
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (StorageManager.data.settings.theme === 'auto' && chartInstance && currentQuestion) {
            renderChart(currentQuestion);
        }
    });

    fetchData();
});

async function fetchData() {
    try {
        const response = await fetch('climate_data.json');
        climateData = await response.json();
        climateData = climateData.filter(d => d.koppen !== 'Unknown');

        document.getElementById('loading').classList.add('hidden');
        document.getElementById('quiz-container').classList.remove('hidden');

        UIRenderer.updateHUD();
        nextQuestion();
    } catch (error) {
        console.error('Error fetching climate data:', error);
        document.getElementById('loading').innerHTML = '<p class="error">データの読み込みに失敗しました。</p>';
    }
}

function nextQuestion() {
    // Check if Daily mode is completed for today
    if (GameState.mode === 'daily') {
        const history = StorageManager.data.stats.dailyHistory || {};
        const isDailyDone = (history[GameState.dailyDateStr] && history[GameState.dailyDateStr].completed) || GameState.dailyIndex >= 5;
        if (isDailyDone) {
            const historyData = history[GameState.dailyDateStr] || {
                score: GameState.dailyAnswers.filter(Boolean).length,
                total: 5,
                answers: GameState.dailyAnswers,
                date: GameState.dailyDateStr
            };
            
            // Hide quiz interactive controls and hints
            document.getElementById('hint-section').classList.add('hidden');
            document.getElementById('btn-next').classList.add('hidden');
            document.getElementById('btn-hint').classList.add('hidden');
            document.getElementById('result-message').classList.add('hidden');
            document.getElementById('explanation-container').classList.add('hidden');
            
            const statsContainer = document.getElementById('climate-stats');
            if (statsContainer) statsContainer.innerHTML = '';
            
            const optionsGrid = document.getElementById('options-grid');
            const inputSection = document.getElementById('input-section');
            if (optionsGrid) optionsGrid.classList.remove('hidden');
            if (inputSection) inputSection.classList.add('hidden');
            
            const emojiSquares = (historyData.answers || []).map(a => a ? '🟩' : '🟥').join('');
            
            optionsGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 2rem 1.5rem; background: var(--stat-summary-bg); border-radius: 16px; border: 1px solid var(--glass-border);">
                    <div style="font-size: 2.2rem; margin-bottom: 0.5rem;">🎉</div>
                    <div style="font-size: 1.25rem; font-weight: 800; color: var(--text-light); margin-bottom: 6px;">本日のデイリーチャレンジ完了！</div>
                    <div style="font-size: 1.1rem; font-weight: 700; color: var(--primary); margin-bottom: 12px;">スコア: ${historyData.score} / 5 正解 (${emojiSquares})</div>
                    <p style="font-size: 0.88rem; color: var(--text-muted); line-height: 1.6; margin-bottom: 1.25rem; max-width: 480px; margin-left: auto; margin-right: auto;">
                        デイリーチャレンジは<strong>1日1回限定（再挑戦不可）</strong>です。<br>
                        明日（午前0時更新）また新しい5問に挑戦できます！<br>
                        他のモード（サバイバル・タイムアタック・苦手特訓）をぜひお楽しみください。
                    </p>
                    <div style="display: flex; justify-content: center; gap: 10px; flex-wrap: wrap;">
                        <button class="btn btn-primary" onclick="UIRenderer.showDailyResultModal(StorageManager.data.stats.dailyHistory['${GameState.dailyDateStr}'] || { score: ${historyData.score}, total: 5, answers: GameState.dailyAnswers, date: '${GameState.dailyDateStr}' })">
                            <span class="material-symbols-rounded">share</span>
                            結果・シェア画面を開く
                        </button>
                        <button class="btn btn-secondary" onclick="GameState.setMode('normal')">
                            <span class="material-symbols-rounded">play_arrow</span>
                            ノーマルモードへ
                        </button>
                    </div>
                </div>
            `;
            return;
        }
    }

    // Reset UI
    document.getElementById('hint-section').classList.add('hidden');
    document.getElementById('btn-next').classList.add('hidden');
    document.getElementById('btn-hint').classList.remove('hidden');
    document.getElementById('result-message').classList.add('hidden');
    document.getElementById('explanation-container').classList.add('hidden');

    const inputField = document.getElementById('answer-input');
    inputField.value = '';
    inputField.disabled = false;
    inputField.style.borderColor = 'var(--glass-border)';
    inputField.style.background = 'var(--input-bg)';
    document.getElementById('btn-submit-answer').disabled = false;

    // Pick question
    currentQuestion = selectNextQuestion();
    if (!currentQuestion) return;

    questionStartTime = performance.now();

    // Render Stats
    const temps = currentQuestion.temperature.map(Number);
    const precips = currentQuestion.precipitation.map(Number);
    const t_mean = temps.reduce((a, b) => a + b, 0) / 12;
    const p_ann = precips.reduce((a, b) => a + b, 0);

    const statsContainer = document.getElementById('climate-stats');
    if (statsContainer) {
        statsContainer.innerHTML = `
            <div class="stat-item">
                <span class="material-symbols-rounded stat-icon" style="color: #ef4444;">thermostat</span>
                <div class="stat-content">
                    <span class="stat-label">年平均気温:</span>
                    <strong class="stat-value">${t_mean.toFixed(1)} ℃</strong>
                </div>
            </div>
            <div class="stat-item">
                <span class="material-symbols-rounded stat-icon" style="color: #3b82f6;">rainy</span>
                <div class="stat-content">
                    <span class="stat-label">年降水量:</span>
                    <strong class="stat-value">${p_ann.toFixed(1)} mm</strong>
                </div>
            </div>
        `;
    }

    renderChart(currentQuestion);
    generateOptions();

    if (answerMode === 'input') {
        setTimeout(() => inputField.focus(), 10);
    }
}

function renderChart(data, targetCanvasId = 'climograph') {
    const canvas = document.getElementById(targetCanvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (targetCanvasId === 'climograph') {
        if (chartInstance) chartInstance.destroy();
    } else if (targetCanvasId === 'station-detail-chart') {
        if (detailChartInstance) detailChartInstance.destroy();
    }

    const getCssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

    const chartTextColor = getCssVar('--chart-text') || '#f8fafc';
    const chartGridColor = getCssVar('--chart-grid') || 'rgba(255,255,255,0.05)';
    const tooltipBgColor = getCssVar('--dropdown-bg') || 'rgba(15, 23, 42, 0.9)';
    const tooltipTextColor = getCssVar('--text-light') || '#f8fafc';
    const tooltipMutedColor = getCssVar('--text-muted') || '#cbd5e1';
    const tooltipBorderColor = getCssVar('--glass-border') || 'rgba(255,255,255,0.1)';

    const labels = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

    const chartConfig = {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '気温 (℃)',
                    data: data.temperature,
                    type: 'line',
                    borderColor: '#ef4444',
                    backgroundColor: '#ef4444',
                    borderWidth: 3,
                    pointRadius: 4,
                    yAxisID: 'y-temp',
                    tension: 0.3
                },
                {
                    label: '降水量 (mm)',
                    data: data.precipitation,
                    type: 'bar',
                    backgroundColor: 'rgba(59, 130, 246, 0.7)',
                    borderColor: '#3b82f6',
                    borderWidth: 1,
                    yAxisID: 'y-precip'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    labels: { color: chartTextColor }
                },
                tooltip: {
                    backgroundColor: tooltipBgColor,
                    titleColor: tooltipTextColor,
                    bodyColor: tooltipMutedColor,
                    borderColor: tooltipBorderColor,
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    grid: { color: chartGridColor },
                    ticks: { color: tooltipMutedColor }
                },
                'y-temp': {
                    type: 'linear',
                    position: 'left',
                    title: { display: true, text: '気温 (℃)', color: '#ef4444' },
                    grid: { color: chartGridColor },
                    ticks: { color: '#ef4444' },
                    suggestedMin: -30,
                    suggestedMax: 40
                },
                'y-precip': {
                    type: 'linear',
                    position: 'right',
                    title: { display: true, text: '降水量 (mm)', color: '#3b82f6' },
                    grid: { drawOnChartArea: false },
                    ticks: { color: '#3b82f6' },
                    suggestedMin: 0,
                    suggestedMax: 400
                }
            }
        }
    };

    if (targetCanvasId === 'climograph') {
        chartInstance = new Chart(ctx, chartConfig);
    } else {
        detailChartInstance = new Chart(ctx, chartConfig);
    }
}

function generateOptions() {
    const grid = document.getElementById('options-grid');
    grid.innerHTML = '';

    const correctType = getDisplayKoppen(currentQuestion.koppen);
    const options = new Set([correctType]);

    const allTypes = [...new Set(climateData.map(d => getDisplayKoppen(d.koppen)))];

    while (options.size < 4) {
        const randomType = allTypes[Math.floor(Math.random() * allTypes.length)];
        options.add(randomType);
    }

    const shuffledOptions = Array.from(options).sort(() => Math.random() - 0.5);

    shuffledOptions.forEach(type => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        btn.textContent = type;
        btn.onclick = () => checkAnswer(type, btn);
        grid.appendChild(btn);
    });
}

function checkAnswer(selectedType, btnElement) {
    const timeTakenMs = performance.now() - questionStartTime;
    const correctType = getDisplayKoppen(currentQuestion.koppen);
    const isCorrect = selectedType.toUpperCase() === correctType.toUpperCase();

    // Disable all option buttons
    const allBtns = document.querySelectorAll('.option-btn');
    allBtns.forEach(b => {
        b.disabled = true;
        if (b.textContent.toUpperCase() === correctType.toUpperCase()) {
            b.classList.add('correct');
        }
    });

    if (btnElement) {
        if (!isCorrect) btnElement.classList.add('wrong');
    } else {
        const inputField = document.getElementById('answer-input');
        if (isCorrect) {
            inputField.style.borderColor = 'var(--success)';
            inputField.style.background = 'var(--success-bg)';
        } else {
            inputField.style.borderColor = 'var(--error)';
            inputField.style.background = 'var(--error-bg)';
        }
    }

    // Sound effect
    if (isCorrect) {
        SoundManager.playCorrect();
    } else {
        SoundManager.playWrong();
    }

    // Persist answer in storage
    StorageManager.recordAnswer(
        currentQuestion.station,
        currentQuestion.country,
        currentQuestion.koppen,
        isCorrect,
        timeTakenMs
    );

    // Track mode-specific counters & streaks
    if (isCorrect) {
        GameState.currentStreak++;
        if (answerMode === 'input') {
            StorageManager.data.stats.inputModeStreak = (StorageManager.data.stats.inputModeStreak || 0) + 1;
        }
        if (GameState.mode === 'weakness') {
            StorageManager.data.stats.weaknessAnswers = (StorageManager.data.stats.weaknessAnswers || 0) + 1;
        }
    } else {
        GameState.currentStreak = 0;
        StorageManager.data.stats.inputModeStreak = 0;
    }

    // Mode-specific handling
    if (GameState.mode === 'survival') {
        if (isCorrect) {
            GameState.survivalStreak++;
        } else {
            GameState.survivalLives--;
        }
        UIRenderer.updateHUD();

        if (GameState.survivalLives <= 0) {
            setTimeout(() => GameState.finishSurvival(), 800);
        }
    } else if (GameState.mode === 'timeattack') {
        if (!GameState.taStarted) {
            if (isCorrect) {
                GameState.taStarted = true;
                GameState.taScore = 1;
                GameState.taTotal = 1;
                GameState.startTATimer();
                SoundManager.playBonus();
                showToast('🚀 タイマースタート！(60秒)', '第1問正解！タイムアタックが始まりました', false, 1800);
            } else {
                GameState.taTotal++;
                showToast('❌ 不正解', '1問目を正解するとタイマーがスタートします', false, 1800);
            }
        } else {
            GameState.taTotal++;
            if (isCorrect) {
                GameState.taScore++;
                GameState.taTimeRemaining += 3.0; // Bonus time
                GameState.taWrongStreak = 0;
                SoundManager.playBonus();
                showToast('⏱️ +3秒 ボーナス！', '', false, 1200);
            } else {
                GameState.taWrongStreak = (GameState.taWrongStreak || 0) + 1;
                if (GameState.taWrongStreak >= 2) {
                    // 連続不正解ペナルティ: 2連続で -3秒、3連続以上で -5秒
                    const penaltySeconds = GameState.taWrongStreak >= 3 ? 5.0 : 3.0;
                    GameState.taTimeRemaining = Math.max(0, GameState.taTimeRemaining - penaltySeconds);
                    SoundManager.playPenalty();
                    showToast(
                        `⏱️ -${penaltySeconds}秒 連続不正解ペナルティ！`,
                        `${GameState.taWrongStreak}問連続ミスにより持ち時間が減少しました`,
                        false,
                        2200
                    );
                    if (GameState.taTimeRemaining <= 0) {
                        UIRenderer.updateHUD();
                        setTimeout(() => GameState.finishTimeAttack(), 300);
                        return;
                    }
                } else {
                    showToast('⚠️ 不正解！', '連続で不正解になると持ち時間が減ります', false, 1500);
                }
            }
        }
        UIRenderer.updateHUD();
    } else if (GameState.mode === 'daily') {
        GameState.dailyAnswers.push(isCorrect);
        GameState.dailyIndex++;
        UIRenderer.updateHUD();
    }

    // Check Achievements
    AchievementManager.check('answer', {
        isCorrect,
        streak: GameState.currentStreak,
        timeMs: timeTakenMs,
        stationData: currentQuestion
    });

    // Show result message
    const msgElement = document.getElementById('result-message');
    msgElement.classList.remove('hidden', 'success', 'error');
    const desc = koppenDescriptions[correctType] || '';

    if (isCorrect) {
        msgElement.classList.add('success');
        msgElement.innerHTML = `正解！<br>ここは <strong>${currentQuestion.station} (${currentQuestion.country})</strong> です。<br>気候区分は <strong>${correctType} (${desc})</strong> です。`;
    } else {
        msgElement.classList.add('error');
        const typedPart = btnElement ? "" : ` あなたの回答: <strong>${selectedType.toUpperCase()}</strong><br>`;
        msgElement.innerHTML = `残念！<br>${typedPart}ここは <strong>${currentQuestion.station} (${currentQuestion.country})</strong> です。<br>正解は <strong>${correctType} (${desc})</strong> でした。`;
    }

    // Reveal hint & buttons
    document.getElementById('hint-section').classList.remove('hidden');
    document.getElementById('location-hint').textContent = `${currentQuestion.station}, ${currentQuestion.country}`;
    document.getElementById('btn-hint').classList.add('hidden');
    
    // In Daily mode at Q5, change button text
    const btnNext = document.getElementById('btn-next');
    if (GameState.mode === 'daily' && GameState.dailyIndex >= 5) {
        btnNext.textContent = '結果を見る';
    } else {
        btnNext.textContent = '次の問題へ';
    }
    btnNext.classList.remove('hidden');

    // Show explanation
    const explanationContainer = document.getElementById('explanation-container');
    const explanationContent = document.getElementById('explanation-content');
    explanationContent.innerHTML = getKoppenExplanation(currentQuestion);
    explanationContainer.classList.remove('hidden');
}

function showHint() {
    document.getElementById('hint-section').classList.remove('hidden');
    document.getElementById('location-hint').textContent = `${currentQuestion.station}, ${currentQuestion.country}`;
    document.getElementById('btn-hint').classList.add('hidden');
}

// ==========================================================================
// 7. Koppen Classification Logic & Explanation Generator
// ==========================================================================
function getKoppenExplanation(data) {
    const temps = data.temperature.map(Number);
    const precips = data.precipitation.map(Number);
    
    const t_mean = temps.reduce((a, b) => a + b, 0) / 12;
    const p_ann = precips.reduce((a, b) => a + b, 0);
    
    const maxTemp = Math.max(...temps);
    const maxTempMonth = temps.indexOf(maxTemp) + 1;
    const minTemp = Math.min(...temps);
    const minTempMonth = temps.indexOf(minTemp) + 1;
    
    // Determine hemisphere based on warm half-year
    const temp_h1 = temps.slice(3, 9).reduce((a, b) => a + b, 0); // Apr-Sep
    const temp_h2 = temps.slice(0, 3).concat(temps.slice(9, 12)).reduce((a, b) => a + b, 0); // Oct-Mar
    
    const isNH = temp_h1 > temp_h2;
    const hemisphere = isNH ? '北半球' : '南半球';
    
    let summer_precip, winter_precip, p_wmax, p_wmin, p_smax, p_smin;
    let summer_months_text, winter_months_text;
    
    if (isNH) {
        summer_precip = precips.slice(3, 9).reduce((a, b) => a + b, 0);
        winter_precip = precips.slice(0, 3).concat(precips.slice(9, 12)).reduce((a, b) => a + b, 0);
        p_wmax = Math.max(...precips.slice(0, 3).concat(precips.slice(9, 12)));
        p_wmin = Math.min(...precips.slice(0, 3).concat(precips.slice(9, 12)));
        p_smax = Math.max(...precips.slice(3, 9));
        p_smin = Math.min(...precips.slice(3, 9));
        summer_months_text = '4月〜9月';
        winter_months_text = '10月〜3月';
    } else {
        summer_precip = precips.slice(0, 3).concat(precips.slice(9, 12)).reduce((a, b) => a + b, 0);
        winter_precip = precips.slice(3, 9).reduce((a, b) => a + b, 0);
        p_smax = Math.max(...precips.slice(0, 3).concat(precips.slice(9, 12)));
        p_smin = Math.min(...precips.slice(0, 3).concat(precips.slice(9, 12)));
        p_wmax = Math.max(...precips.slice(3, 9));
        p_wmin = Math.min(...precips.slice(3, 9));
        summer_months_text = '10月〜3月';
        winter_months_text = '4月〜9月';
    }
    
    let p_th;
    let threshold_type = "";
    if (summer_precip >= 0.7 * p_ann) {
        p_th = 20 * t_mean + 280;
        threshold_type = "夏に雨が多い（夏雨型：" + summer_months_text + "の降水量が年間の70%以上）ため、乾燥限界値 = 20 × 年平均気温 + 280";
    } else if (winter_precip >= 0.7 * p_ann) {
        p_th = 20 * t_mean;
        threshold_type = "冬に雨が多い（冬雨型：" + winter_months_text + "の降水量が年間の70%以上）ため、乾燥限界値 = 20 × 年平均気温";
    } else {
        p_th = 20 * t_mean + 140;
        threshold_type = "降水量が年中平均している（年中湿潤・平均型）ため、乾燥限界値 = 20 × 年平均気温 + 140";
    }
    
    let explanationSteps = [];
    
    explanationSteps.push(
        "<div class=\"stat-summary\">" +
            "<h4>観測データのまとめ</h4>" +
            "<div class=\"stat-grid\">" +
                "<div><span>年平均気温:</span> <strong>" + t_mean.toFixed(1) + " ℃</strong></div>" +
                "<div><span>年降水量:</span> <strong>" + p_ann.toFixed(1) + " mm</strong></div>" +
                "<div><span>最暖月気温:</span> <strong>" + maxTemp.toFixed(1) + " ℃</strong> (" + maxTempMonth + "月)</div>" +
                "<div><span>最寒月気温:</span> <strong>" + minTemp.toFixed(1) + " ℃</strong> (" + minTempMonth + "月)</div>" +
            "</div>" +
        "</div>"
    );

    let stepNumber = 1;
    
    // Check E (Polar)
    if (maxTemp < 10) {
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>寒帯 (E) の判定</h5>" +
                "<p>最暖月の平均気温が <strong>" + maxTemp.toFixed(1) + " ℃</strong> で、10℃未満です。</p>" +
                "<p class=\"decision-met\">➔ <strong>寒帯 (E)</strong> に分類されます。</p>" +
            "</div>"
        );
        
        if (maxTemp < 0) {
            explanationSteps.push(
                "<div class=\"step-card\">" +
                    "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                    "<h5>気候区分の決定</h5>" +
                    "<p>最暖月の平均気温が <strong>" + maxTemp.toFixed(1) + " ℃</strong> で、0℃未満です。</p>" +
                    "<p class=\"decision-met\">➔ <strong>氷雪気候 (EF)</strong> となります。</p>" +
                "</div>"
            );
        } else {
            explanationSteps.push(
                "<div class=\"step-card\">" +
                    "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                    "<h5>気候区分の決定</h5>" +
                    "<p>最暖月の平均気温が <strong>" + maxTemp.toFixed(1) + " ℃</strong> で、0℃以上10℃未満です。</p>" +
                    "<p class=\"decision-met\">➔ <strong>ツンドラ気候 (ET)</strong> となります。</p>" +
                "</div>"
            );
        }
        return explanationSteps.join("");
    } else {
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>寒帯 (E) の判定</h5>" +
                "<p>最暖月の平均気温が <strong>" + maxTemp.toFixed(1) + " ℃</strong> で、10℃以上あります。</p>" +
                "<p class=\"decision-not-met\">➔ 寒帯 (E) ではありません。</p>" +
            "</div>"
        );
    }
    
    // Check B (Dry)
    const isDry = p_ann < p_th;
    explanationSteps.push(
        "<div class=\"step-card\">" +
            "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
            "<h5>乾燥帯 (B) の判定</h5>" +
            "<p>半球判定: 気温の推移から <strong>" + hemisphere + "</strong> と判定されます。</p>" +
            "<p>降水パターン判定: " + threshold_type + " = <strong>" + p_th.toFixed(1) + " mm</strong> となります。</p>" +
            "<p>年降水量 <strong>" + p_ann.toFixed(1) + " mm</strong> と乾燥限界値 <strong>" + p_th.toFixed(1) + " mm</strong> を比較します。</p>" +
            (isDry ? 
                "<p class=\"decision-met\">➔ 年降水量が乾燥限界値未満であるため、<strong>乾燥帯 (B)</strong> に分類されます。</p>" : 
                "<p class=\"decision-not-met\">➔ 年降水量が乾燥限界値以上であるため、乾燥帯 (B) ではありません。</p>"
            ) +
        "</div>"
    );
    
    if (isDry) {
        const isDesert = p_ann < 0.5 * p_th;
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>砂漠 (BW) / ステップ (BS) の判定</h5>" +
                "<p>年降水量が乾燥限界値の半分 (0.5 × P_th = <strong>" + (0.5 * p_th).toFixed(1) + " mm</strong>) 未満かどうかを判定します。</p>" +
                (isDesert ? 
                    "<p class=\"decision-met\">➔ 限界値の半分未満のため、<strong>砂漠気候 (BW)</strong> です。</p>" :
                    "<p class=\"decision-met\">➔ 限界値の半分以上のため、<strong>ステップ気候 (BS)</strong> です。</p>"
                ) +
            "</div>"
        );
        
        const isHot = t_mean >= 18;
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>温度区分の判定 (h/k)</h5>" +
                "<p>年平均気温が <strong>" + t_mean.toFixed(1) + " ℃</strong> です。18℃以上かどうかを判定します。</p>" +
                (isHot ? 
                    "<p class=\"decision-met\">➔ 18℃以上のため、高温型の <strong>h</strong> です。</p>" :
                    "<p class=\"decision-met\">➔ 18℃未満のため、低温型の <strong>k</strong> です。</p>"
                ) +
                (StorageManager.data.settings.scope === 'highschool' ? 
                    "<p class=\"decision-met\" style=\"color: var(--primary) !important;\">➔ 高校地理の範囲では h/k は区別しないため、<strong>" + (isDesert ? 'BW' : 'BS') + " (" + (koppenDescriptions[isDesert ? 'BW' : 'BS'] || '') + ")</strong> となります。</p>" :
                    "<p class=\"decision-met\">➔ 結論: <strong>" + (isDesert ? 'BW' : 'BS') + (isHot ? 'h' : 'k') + " (" + (koppenDescriptions[(isDesert ? 'BW' : 'BS') + (isHot ? 'h' : 'k')] || '') + ")</strong> となります。</p>"
                ) +
            "</div>"
        );
        return explanationSteps.join("");
    }
    
    // Check A, C, D
    let climateZone = "";
    if (minTemp >= 18) {
        climateZone = "A";
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>熱帯・温帯・亜寒帯の判定</h5>" +
                "<p>最寒月の平均気温が <strong>" + minTemp.toFixed(1) + " ℃</strong> です。これが18℃以上であるかを判定します。</p>" +
                "<p class=\"decision-met\">➔ 18℃以上のため、<strong>熱帯 (A)</strong> に分類されます。</p>" +
            "</div>"
        );
        
        const p_min = Math.min(...precips);
        const p_min_month = precips.indexOf(p_min) + 1;
        const isAf = p_min >= 60;
        
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>熱帯の細分判定</h5>" +
                "<p>最少雨月の降水量 (<strong>" + p_min.toFixed(1) + " mm</strong>, " + p_min_month + "月) を確認します。</p>" +
                (isAf ? 
                    "<p class=\"decision-met\">➔ 最少雨月降水量が60mm以上のため、<strong>熱帯雨林気候 (Af)</strong> です。</p>" :
                    "<p>最少雨月降水量が60mm未満です。モンスーン気候の閾値 (100 - 年降水量 / 25 = <strong>" + (100 - p_ann/25).toFixed(1) + " mm</strong>) と比較します。</p>" +
                     (p_min >= 100 - p_ann / 25 ?
                        "<p class=\"decision-met\">➔ 最少雨月降水量が閾値以上のため、<strong>熱帯モンスーン気候 (Am)</strong> です。</p>" :
                        "<p class=\"decision-met\">➔ 最少雨月降水量が閾値未満のため、<strong>サバナ気候 (Aw)</strong> です。</p>"
                     )
                ) +
            "</div>"
        );
        return explanationSteps.join("");
    } else if (minTemp >= -3) {
        climateZone = "C";
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>熱帯・温帯・亜寒帯の判定</h5>" +
                "<p>最寒月の平均気温が <strong>" + minTemp.toFixed(1) + " ℃</strong> です。これが -3℃以上18℃未満 の範囲にあるかを判定します。</p>" +
                "<p class=\"decision-met\">➔ 範囲内のため、<strong>温帯 (C)</strong> に分類されます。</p>" +
            "</div>"
        );
    } else {
        climateZone = "D";
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>熱帯・温帯・亜寒帯の判定</h5>" +
                "<p>最寒月の平均気温が <strong>" + minTemp.toFixed(1) + " ℃</strong> です。これが -3℃未満かつ 最暖月平均気温が 10℃以上 であるかを判定します。</p>" +
                "<p class=\"decision-met\">➔ 条件を満たすため、<strong>亜寒帯/冷帯 (D)</strong> に分類されます。</p>" +
            "</div>"
        );
    }
    
    // 2nd letter (s/w/f)
    let precipLetter = "f";
    let precipExplanation = "";
    const isS = p_smin < 40 && p_smin < p_wmax / 3;
    const isW = p_wmin < p_smax / 10;
    
    if (isS) {
        precipLetter = "s";
        precipExplanation = "夏期最少雨月の降水量 (<strong>" + p_smin.toFixed(1) + " mm</strong>) が40mm未満かつ冬期最多雨月の3分の1未満であるため、夏季乾燥の <strong>s</strong> となります。";
    } else if (isW) {
        precipLetter = "w";
        precipExplanation = "冬期最少雨月の降水量 (<strong>" + p_wmin.toFixed(1) + " mm</strong>) が夏期最多雨月の10分の1未満であるため、冬季乾燥の <strong>w</strong> となります。";
    } else {
        precipLetter = "f";
        precipExplanation = "乾燥条件（夏季乾燥 s、冬季乾燥 w）のどちらも満たさないため、湿潤の <strong>f</strong> となります。";
    }
    
    explanationSteps.push(
        "<div class=\"step-card\">" +
            "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
            "<h5>降水パターンの判定 (s/w/f)</h5>" +
            "<p>夏期（温暖な半年）の最少雨月降水量: <strong>" + p_smin.toFixed(1) + " mm</strong>, 冬期最多雨月: <strong>" + p_wmax.toFixed(1) + " mm</strong></p>" +
            "<p>冬期（寒冷な半年）の最少雨月降水量: <strong>" + p_wmin.toFixed(1) + " mm</strong>, 夏期最多雨月: <strong>" + p_smax.toFixed(1) + " mm</strong></p>" +
            "<p class=\"decision-met\">➔ " + precipExplanation + "</p>" +
        "</div>"
    );
    
    // 3rd letter (a/b/c/d)
    let tempLetter = "c";
    let tempExplanation = "";
    const monthsAbove10 = temps.filter(t => t >= 10).length;
    
    if (maxTemp >= 22) {
        tempLetter = "a";
        tempExplanation = "最暖月の平均気温が <strong>" + maxTemp.toFixed(1) + " ℃</strong> で、22℃以上であるため <strong>a</strong> です。";
    } else if (monthsAbove10 >= 4) {
        tempLetter = "b";
        tempExplanation = "最暖月が22℃未満ですが、10℃以上の月が <strong>" + monthsAbove10 + "ヶ月</strong> あり、4ヶ月以上であるため <strong>b</strong> です。";
    } else {
        if (climateZone === "D" && minTemp < -38) {
            tempLetter = "d";
            tempExplanation = "最暖月が22℃未満で10℃以上の月が <strong>" + monthsAbove10 + "ヶ月</strong> (4ヶ月未満) であり、さらに最寒月が -38℃未満 (<strong>" + minTemp.toFixed(1) + " ℃</strong>) であるため厳寒の <strong>d</strong> です。";
        } else {
            tempLetter = "c";
            tempExplanation = "最暖月が22℃未満で10℃以上の月が <strong>" + monthsAbove10 + "ヶ月</strong> (4ヶ月未満) であるため <strong>c</strong> です。";
        }
    }

    const showStep5 = !(StorageManager.data.settings.scope === 'highschool' && (climateZone === 'D' || precipLetter === 's' || precipLetter === 'w'));
    
    if (showStep5) {
        explanationSteps.push(
            "<div class=\"step-card\">" +
                "<span class=\"step-badge\">ステップ " + (stepNumber++) + "</span>" +
                "<h5>気温による細分判定 (a/b/c/d)</h5>" +
                "<p>最暖月平均気温: <strong>" + maxTemp.toFixed(1) + " ℃</strong>、10℃以上の月数: <strong>" + monthsAbove10 + "ヶ月</strong>" + (climateZone === "D" ? "、最寒月平均気温: <strong>" + minTemp.toFixed(1) + " ℃</strong>" : "") + "</p>" +
                "<p class=\"decision-met\">➔ " + tempExplanation + "</p>" +
            "</div>"
        );
    }
    
    const finalCode = climateZone + precipLetter + tempLetter;
    const displayCode = getDisplayKoppen(finalCode);
    let explanationText = "➔ 結論: <strong>" + finalCode + " (" + (koppenDescriptions[finalCode] || '') + ")</strong> となります。";
    if (StorageManager.data.settings.scope === 'highschool' && finalCode !== displayCode) {
        explanationText += "<br><span style='color: var(--primary); font-weight: bold;'>※高校地理の範囲では、簡略化して <strong>" + displayCode + " (" + (koppenDescriptions[displayCode] || '') + ")</strong> として扱います。</span>";
    }

    explanationSteps.push(
        "<div class='step-card final-decision'>" +
            "<span class='step-badge success'>判定結果</span>" +
            "<h5>気候区分の確定</h5>" +
            "<p class='decision-met'>" + explanationText + "</p>" +
        "</div>"
    );
    
    return explanationSteps.join("");
}

// ==========================================================================
// 8. UI Renderer & Modal Handlers
// ==========================================================================
let collectionCurrentGroup = 'all';
let collectionCurrentPage = 1;
const COLLECTION_PER_PAGE = 30;

const UIRenderer = {
    updateHUD() {
        const hud = document.getElementById('mode-hud');
        if (!hud) return;

        if (GameState.mode === 'normal') {
            hud.classList.add('hidden');
            hud.innerHTML = '';
            return;
        }

        hud.classList.remove('hidden');

        if (GameState.mode === 'survival') {
            let hearts = '';
            for (let i = 0; i < 3; i++) {
                if (i < GameState.survivalLives) {
                    hearts += '❤️';
                } else {
                    hearts += '<span class="hud-heart-lost">🖤</span>';
                }
            }
            const best = StorageManager.data.stats.bestSurvivalStreak || 0;
            hud.innerHTML = `
                <div class="hud-lives">${hearts}</div>
                <div class="hud-item">
                    <span class="material-symbols-rounded" style="color: #f59e0b;">local_fire_department</span>
                    <span>連続正解: <strong>${GameState.survivalStreak}</strong></span>
                </div>
                <div class="hud-item">
                    <span class="material-symbols-rounded" style="color: #ec4899;">trophy</span>
                    <span>最高: <strong>${best}</strong></span>
                </div>
            `;
        } else if (GameState.mode === 'timeattack') {
            const time = Math.max(0, GameState.taTimeRemaining).toFixed(1);
            const isWarning = GameState.taTimeRemaining <= 10;
            const pct = Math.min(100, (GameState.taTimeRemaining / 60) * 100);
            
            if (!GameState.taStarted) {
                hud.innerHTML = `
                    <div class="timer-container" style="max-width: none;">
                        <span class="material-symbols-rounded" style="color: var(--primary);">timer</span>
                        <span class="timer-digits">${time}s</span>
                        <span class="hud-badge" style="background: rgba(59, 130, 246, 0.15); color: #38bdf8; border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 20px; padding: 2px 10px; font-size: 0.8rem; margin-left: 4px;">
                            🎯 1問目正解でタイマースタート！
                        </span>
                    </div>
                    <div class="hud-item">
                        <span class="material-symbols-rounded" style="color: var(--success);">check_circle</span>
                        <span>正解数: <strong>0</strong></span>
                    </div>
                `;
            } else {
                hud.innerHTML = `
                    <div class="timer-container">
                        <span class="material-symbols-rounded" style="color: var(--primary);">timer</span>
                        <span class="timer-digits ${isWarning ? 'warning' : ''}">${time}s</span>
                        <div class="timer-bar-track">
                            <div class="timer-bar-fill ${isWarning ? 'warning' : ''}" style="width: ${pct}%;"></div>
                        </div>
                    </div>
                    <div class="hud-item">
                        <span class="material-symbols-rounded" style="color: var(--success);">check_circle</span>
                        <span>正解数: <strong>${GameState.taScore}</strong></span>
                    </div>
                    ${GameState.taWrongStreak > 0 ? `
                        <div class="hud-item hud-penalty-warning">
                            <span class="material-symbols-rounded" style="color: #ef4444;">warning</span>
                            <span>連続ミス: <strong>${GameState.taWrongStreak}</strong></span>
                        </div>
                    ` : ''}
                `;
            }
        } else if (GameState.mode === 'weakness') {
            hud.innerHTML = `
                <div class="hud-badge">
                    <span class="material-symbols-rounded">psychology</span>
                    <span>苦手特訓モード: 誤答率の高い区分・地点を集中出題中</span>
                </div>
            `;
        } else if (GameState.mode === 'daily') {
            const history = StorageManager.data.stats.dailyHistory || {};
            const isCompleted = (history[GameState.dailyDateStr] && history[GameState.dailyDateStr].completed) || GameState.dailyIndex >= 5;
            
            let dots = '';
            for (let i = 0; i < 5; i++) {
                let statusClass = '';
                let label = i + 1;
                if (i < GameState.dailyAnswers.length) {
                    statusClass = GameState.dailyAnswers[i] ? 'correct' : 'wrong';
                    label = GameState.dailyAnswers[i] ? '✓' : '✗';
                } else if (i === GameState.dailyIndex && !isCompleted) {
                    statusClass = 'current';
                }
                dots += `<span class="daily-dot ${statusClass}">${label}</span>`;
            }

            if (isCompleted) {
                hud.innerHTML = `
                    <div class="daily-hud-content">
                        <div class="hud-item">
                            <span class="material-symbols-rounded" style="color: var(--success);">check_circle</span>
                            <span>本日(<strong>${GameState.dailyDateStr}</strong>)の挑戦: <strong style="color: var(--success);">完了（1日1回限定）</strong></span>
                        </div>
                        <div class="daily-dots">${dots}</div>
                    </div>
                `;
            } else {
                hud.innerHTML = `
                    <div class="daily-hud-content">
                        <div class="hud-item">
                            <span class="material-symbols-rounded" style="color: var(--primary);">calendar_today</span>
                            <span>本日(<strong>${GameState.dailyDateStr}</strong>)の挑戦: <strong>${Math.min(5, GameState.dailyIndex + 1)}/5</strong></span>
                        </div>
                        <div class="daily-dots">${dots}</div>
                    </div>
                `;
            }
        }
    },

    openCollectionModal() {
        collectionCurrentPage = 1;
        this.renderCollection();
        openModal('modal-collection');
    },

    renderCollection() {
        const mastery = StorageManager.data.stats.stationMastery || {};
        const totalStations = climateData.length;
        const masteredCount = Object.values(mastery).filter(m => m.correct > 0).length;
        const pct = totalStations > 0 ? ((masteredCount / totalStations) * 100).toFixed(1) : '0.0';

        // Progress bar
        document.getElementById('collection-progress-text').textContent = `${masteredCount} / ${totalStations} 地点 (${pct}%)`;
        document.getElementById('collection-progress-bar').style.width = `${pct}%`;

        // Filter data
        const searchInput = (document.getElementById('collection-search-input')?.value || '').trim().toLowerCase();
        const statusFilter = document.getElementById('collection-status-filter')?.value || 'all';

        const filtered = climateData.filter(item => {
            const stationKey = `${item.station}_${item.country}`;
            const isMastered = (mastery[stationKey] && mastery[stationKey].correct > 0);

            // Status filter
            if (statusFilter === 'mastered' && !isMastered) return false;
            if (statusFilter === 'unmastered' && isMastered) return false;

            // Group filter (A, B, C, D, E)
            if (collectionCurrentGroup !== 'all') {
                if (!item.koppen.startsWith(collectionCurrentGroup)) return false;
            }

            // Search filter
            if (searchInput) {
                const matchStation = item.station.toLowerCase().includes(searchInput);
                const matchCountry = item.country.toLowerCase().includes(searchInput);
                const matchKoppen = item.koppen.toLowerCase().includes(searchInput);
                if (!matchStation && !matchCountry && !matchKoppen) return false;
            }

            return true;
        });

        // Paginate
        const totalPages = Math.ceil(filtered.length / COLLECTION_PER_PAGE) || 1;
        if (collectionCurrentPage > totalPages) collectionCurrentPage = totalPages;
        const start = (collectionCurrentPage - 1) * COLLECTION_PER_PAGE;
        const pageItems = filtered.slice(start, start + COLLECTION_PER_PAGE);

        const grid = document.getElementById('collection-grid');
        grid.innerHTML = '';

        if (pageItems.length === 0) {
            grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 2rem;">該当する地点が見つかりません。</div>';
        } else {
            pageItems.forEach(item => {
                const stationKey = `${item.station}_${item.country}`;
                const isMastered = (mastery[stationKey] && mastery[stationKey].correct > 0);
                const displayKoppen = getDisplayKoppen(item.koppen);
                const desc = koppenDescriptions[displayKoppen] || '';
                const mainZone = item.koppen.charAt(0);

                const card = document.createElement('div');
                card.className = `station-card ${isMastered ? 'mastered' : 'unmastered'}`;

                if (isMastered) {
                    card.innerHTML = `
                        <div class="station-card-top">
                            <div>
                                <div class="station-name">${item.station}</div>
                                <div class="station-country">${item.country}</div>
                            </div>
                            <span class="climate-badge badge-${mainZone}">${displayKoppen}</span>
                        </div>
                        <div class="station-card-bottom">
                            <span style="font-size: 0.72rem; color: var(--text-muted);">${desc}</span>
                            <button class="card-view-btn" onclick="UIRenderer.openStationDetail('${item.station}', '${item.country}')">
                                <span class="material-symbols-rounded" style="font-size: 14px;">bar_chart</span>
                                雨温図
                            </button>
                        </div>
                    `;
                } else {
                    card.innerHTML = `
                        <div class="station-card-top">
                            <div>
                                <div class="station-name">???</div>
                                <div class="station-country">${item.country}</div>
                            </div>
                            <span class="material-symbols-rounded" style="color: var(--text-muted); font-size: 20px;">lock</span>
                        </div>
                        <div class="station-card-bottom">
                            <span style="font-size: 0.72rem; color: var(--text-muted);">クイズで正解して解放</span>
                        </div>
                    `;
                }
                grid.appendChild(card);
            });
        }

        // Render Pagination
        const pagination = document.getElementById('collection-pagination');
        pagination.innerHTML = '';
        if (totalPages > 1) {
            pagination.innerHTML = `
                <button class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.78rem;" ${collectionCurrentPage <= 1 ? 'disabled' : ''} onclick="changeCollectionPage(-1)">前へ</button>
                <span style="font-size: 0.82rem; color: var(--text-muted); font-weight: 600;">${collectionCurrentPage} / ${totalPages}</span>
                <button class="btn btn-secondary" style="padding: 4px 10px; font-size: 0.78rem;" ${collectionCurrentPage >= totalPages ? 'disabled' : ''} onclick="changeCollectionPage(1)">次へ</button>
            `;
        }
    },

    openStationDetail(station, country) {
        const found = climateData.find(d => d.station === station && d.country === country);
        if (!found) return;

        const displayKoppen = getDisplayKoppen(found.koppen);
        const desc = koppenDescriptions[displayKoppen] || '';

        document.getElementById('station-detail-title').textContent = `${found.station} (${found.country})`;
        document.getElementById('station-detail-meta').innerHTML = `
            <div style="font-size: 0.95rem; font-weight: 700; color: var(--primary);">
                気候区分: ${displayKoppen} (${desc})
            </div>
        `;

        const temps = found.temperature.map(Number);
        const precips = found.precipitation.map(Number);
        const t_mean = (temps.reduce((a, b) => a + b, 0) / 12).toFixed(1);
        const p_ann = precips.reduce((a, b) => a + b, 0).toFixed(1);

        document.getElementById('station-detail-stats').innerHTML = `
            <div class="stat-item">
                <span class="material-symbols-rounded stat-icon" style="color: #ef4444;">thermostat</span>
                <div class="stat-content">
                    <span class="stat-label">年平均気温:</span>
                    <strong class="stat-value">${t_mean} ℃</strong>
                </div>
            </div>
            <div class="stat-item">
                <span class="material-symbols-rounded stat-icon" style="color: #3b82f6;">rainy</span>
                <div class="stat-content">
                    <span class="stat-label">年降水量:</span>
                    <strong class="stat-value">${p_ann} mm</strong>
                </div>
            </div>
        `;

        openModal('modal-station-detail');
        setTimeout(() => renderChart(found, 'station-detail-chart'), 50);
    },

    openAnalyticsModal() {
        const stats = StorageManager.data.stats;
        const total = stats.totalAnswered || 0;
        const correct = stats.totalCorrect || 0;
        const acc = total > 0 ? ((correct / total) * 100).toFixed(1) : 0;

        document.getElementById('stat-total-answered').textContent = total;
        document.getElementById('stat-overall-accuracy').textContent = `${acc}%`;
        document.getElementById('stat-best-survival').textContent = `${stats.bestSurvivalStreak || 0}問`;
        document.getElementById('stat-best-timeattack').textContent = `${stats.bestTimeAttackScore || 0}点`;

        // Calculate Worst 3 Weak Categories
        const catStats = stats.categoryStats || {};
        const catList = Object.keys(catStats)
            .map(code => {
                const s = catStats[code];
                const rate = s.total > 0 ? (s.correct / s.total) : 1;
                return { code, total: s.total, correct: s.correct, rate };
            })
            .filter(c => c.total >= 1)
            .sort((a, b) => a.rate - b.rate || b.total - a.total);

        const worst3 = catList.slice(0, 3);
        const weaknessContainer = document.getElementById('weakness-cards-container');
        weaknessContainer.innerHTML = '';

        if (worst3.length === 0) {
            weaknessContainer.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); font-size: 0.85rem;">まだ回答データがありません。クイズを解くと苦手分析が表示されます！</div>';
        } else {
            worst3.forEach(item => {
                const desc = koppenDescriptions[item.code] || '';
                const pct = (item.rate * 100).toFixed(0);
                const card = document.createElement('div');
                card.className = 'weakness-item-card';
                card.innerHTML = `
                    <div class="weak-type">${item.code}</div>
                    <div class="weak-name">${desc}</div>
                    <div class="weak-rate">正答率: ${pct}% (${item.correct}/${item.total})</div>
                `;
                weaknessContainer.appendChild(card);
            });
        }

        // Breakdown Table
        const breakdownTable = document.getElementById('category-breakdown-table');
        breakdownTable.innerHTML = '';

        const allAvailableTypes = [...new Set(climateData.map(d => getDisplayKoppen(d.koppen)))].sort();
        allAvailableTypes.forEach(code => {
            const cStat = catStats[code] || { total: 0, correct: 0 };
            const rate = cStat.total > 0 ? ((cStat.correct / cStat.total) * 100).toFixed(0) : 0;
            const desc = koppenDescriptions[code] || '';
            const mainZone = code.charAt(0);

            const row = document.createElement('div');
            row.className = 'cat-row';
            row.innerHTML = `
                <div class="cat-meta-left">
                    <span class="climate-badge badge-${mainZone}">${code}</span>
                    <span class="cat-desc">${desc}</span>
                </div>
                <div class="cat-bar-wrap">
                    <div class="cat-progress-track">
                        <div class="cat-progress-fill" style="width: ${rate}%; background: ${rate >= 70 ? 'var(--success)' : rate >= 40 ? '#f59e0b' : '#ef4444'};"></div>
                    </div>
                </div>
                <div class="cat-stat-nums">
                    <strong>${rate}%</strong> <span style="font-size: 0.72rem; color: var(--text-muted);">(${cStat.correct}/${cStat.total})</span>
                </div>
            `;
            breakdownTable.appendChild(row);
        });

        openModal('modal-analytics');
    },

    openAchievementsModal() {
        const unlockedList = StorageManager.data.unlockedAchievements;
        const total = ACHIEVEMENTS.length;
        const unlockedCount = unlockedList.length;

        const normalTotal = ACHIEVEMENTS.filter(a => !a.secret).length;
        const secretTotal = ACHIEVEMENTS.filter(a => a.secret).length;
        const normalUnlocked = unlockedList.filter(id => {
            const def = ACHIEVEMENTS.find(a => a.id === id || a.id === (id && id.id));
            return def && !def.secret;
        }).length;
        const secretUnlocked = unlockedList.filter(id => {
            const def = ACHIEVEMENTS.find(a => a.id === id || a.id === (id && id.id));
            return def && def.secret;
        }).length;

        document.getElementById('achievement-unlocked-summary').textContent = `${unlockedCount} / ${total} 解除 (通常 ${normalUnlocked}/${normalTotal}・隠し ${secretUnlocked}/${secretTotal})`;

        const countAll = document.getElementById('achieve-count-all');
        if (countAll) countAll.textContent = `${unlockedCount}/${total}`;
        const countNormal = document.getElementById('achieve-count-normal');
        if (countNormal) countNormal.textContent = `${normalUnlocked}/${normalTotal}`;
        const countSecret = document.getElementById('achieve-count-secret');
        if (countSecret) countSecret.textContent = `${secretUnlocked}/${secretTotal}`;

        this.renderAchievementsList();
        openModal('modal-achievements');
    },

    renderAchievementsList() {
        const unlockedList = StorageManager.data.unlockedAchievements;
        const grid = document.getElementById('achievements-grid');
        if (!grid) return;
        grid.innerHTML = '';

        let list = ACHIEVEMENTS;
        if (currentAchieveFilter === 'normal') {
            list = ACHIEVEMENTS.filter(a => !a.secret);
        } else if (currentAchieveFilter === 'secret') {
            list = ACHIEVEMENTS.filter(a => a.secret);
        }

        list.forEach(achieve => {
            const record = unlockedList.find(a => a.id === achieve.id || a === achieve.id || (typeof a === 'object' && a.id === achieve.id));
            const isUnlocked = !!record;
            const unlockedDate = record && record.unlockedAt ? new Date(record.unlockedAt).toLocaleDateString('ja-JP') : '';
            const isSecret = !!achieve.secret;

            const card = document.createElement('div');
            if (isSecret) {
                card.className = `achievement-card ${isUnlocked ? 'unlocked secret-unlocked' : 'secret-locked'}`;
            } else {
                card.className = `achievement-card ${isUnlocked ? 'unlocked' : 'locked'}`;
            }

            if (isSecret && !isUnlocked) {
                card.innerHTML = `
                    <div class="achieve-icon-box">
                        <span class="material-symbols-rounded">help</span>
                    </div>
                    <div class="achieve-info">
                        <div class="achieve-name">
                            <span>🔒 シークレット実績</span>
                            <span class="secret-tag">SECRET</span>
                        </div>
                        <div class="achieve-desc" style="color: #a855f7; font-style: italic;">💡 ヒント: ${achieve.hint || '条件非公開'}</div>
                    </div>
                `;
            } else if (isSecret && isUnlocked) {
                card.innerHTML = `
                    <div class="achieve-icon-box">
                        <span class="material-symbols-rounded">${achieve.icon}</span>
                    </div>
                    <div class="achieve-info">
                        <div class="achieve-name">
                            <span>${achieve.name}</span>
                            <span class="secret-tag unlocked">✨ SECRET 解除</span>
                        </div>
                        <div class="achieve-desc">${achieve.desc}</div>
                        <div class="achieve-date">✓ ${unlockedDate} 解除</div>
                    </div>
                `;
            } else {
                card.innerHTML = `
                    <div class="achieve-icon-box">
                        <span class="material-symbols-rounded">${isUnlocked ? achieve.icon : 'lock'}</span>
                    </div>
                    <div class="achieve-info">
                        <div class="achieve-name">${achieve.name}</div>
                        <div class="achieve-desc">${achieve.desc}</div>
                        ${isUnlocked ? `<div class="achieve-date">✓ ${unlockedDate} 解除</div>` : ''}
                    </div>
                `;
            }
            grid.appendChild(card);
        });
    },

    showSurvivalResultModal(streak, isNewRecord) {
        document.getElementById('result-mode-badge').textContent = 'SURVIVAL FINISHED';
        document.getElementById('result-modal-title').textContent = 'ゲームオーバー';
        document.getElementById('result-new-record').classList.toggle('hidden', !isNewRecord);

        const retryBtn = document.getElementById('btn-retry-mode');
        if (retryBtn) retryBtn.classList.remove('hidden');

        document.getElementById('result-score-label').textContent = '連続正解数';
        document.getElementById('result-score-value').textContent = streak;

        const best = StorageManager.data.stats.bestSurvivalStreak || 0;
        document.getElementById('result-sub-stats').innerHTML = `
            <div class="sub-stat-item">
                <span class="sub-stat-label">自己ベスト</span>
                <strong class="sub-stat-val">${best}問</strong>
            </div>
            <div class="sub-stat-item">
                <span class="sub-stat-label">通算正解</span>
                <strong class="sub-stat-val">${StorageManager.data.stats.totalCorrect}問</strong>
            </div>
        `;

        const shareText = `Climate Challenge (サバイバル)\n連続正解記録: ${streak}問！🔥\n#ケッペンクイズ #ClimateChallenge\nhttps://kentarourus.github.io/K-ppen_quiz/index.html`;
        document.getElementById('share-text-preview').textContent = shareText;

        openModal('modal-result');
    },

    showTimeAttackResultModal(score, total, isNewRecord) {
        document.getElementById('result-mode-badge').textContent = 'TIME ATTACK FINISHED';
        document.getElementById('result-modal-title').textContent = 'タイムアップ！';
        document.getElementById('result-new-record').classList.toggle('hidden', !isNewRecord);

        const retryBtn = document.getElementById('btn-retry-mode');
        if (retryBtn) retryBtn.classList.remove('hidden');

        document.getElementById('result-score-label').textContent = '正解スコア';
        document.getElementById('result-score-value').textContent = `${score}問`;

        const acc = total > 0 ? ((score / total) * 100).toFixed(0) : 0;
        const best = StorageManager.data.stats.bestTimeAttackScore || 0;
        document.getElementById('result-sub-stats').innerHTML = `
            <div class="sub-stat-item">
                <span class="sub-stat-label">正答率</span>
                <strong class="sub-stat-val">${acc}%</strong>
            </div>
            <div class="sub-stat-item">
                <span class="sub-stat-label">総解答数</span>
                <strong class="sub-stat-val">${total}問</strong>
            </div>
            <div class="sub-stat-item">
                <span class="sub-stat-label">自己ベスト</span>
                <strong class="sub-stat-val">${best}問</strong>
            </div>
        `;

        const shareText = `Climate Challenge (タイムアタック 60s)\nスコア: ${score}問正解！(正答率: ${acc}%)\n#ケッペンクイズ #ClimateChallenge\nhttps://kentarourus.github.io/K-ppen_quiz/index.html`;
        document.getElementById('share-text-preview').textContent = shareText;

        openModal('modal-result');
    },

    showDailyResultModal(dailyData) {
        document.getElementById('result-mode-badge').textContent = 'DAILY CHALLENGE';
        document.getElementById('result-modal-title').textContent = '本日のデイリー完了！';
        document.getElementById('result-new-record').classList.add('hidden');

        // Disallow retry for Daily mode
        const retryBtn = document.getElementById('btn-retry-mode');
        if (retryBtn) retryBtn.classList.add('hidden');

        document.getElementById('result-score-label').textContent = '本日のスコア';
        document.getElementById('result-score-value').textContent = `${dailyData.score} / ${dailyData.total}`;

        const emojiSquares = (dailyData.answers || []).map(a => a ? '🟩' : '🟥').join('');

        document.getElementById('result-sub-stats').innerHTML = `
            <div class="sub-stat-item" style="flex: 1;">
                <span class="sub-stat-label">正誤結果 (1日1回限定)</span>
                <strong class="sub-stat-val" style="font-size: 1.25rem;">${emojiSquares}</strong>
            </div>
        `;

        const dateStr = dailyData.date || getTodayDateString();
        const shareText = `Climate Challenge (${dateStr})\nスコア: ${dailyData.score}/${dailyData.total} 正解！ ${emojiSquares}\n#ケッペンクイズ #ClimateChallenge\nhttps://kentarourus.github.io/K-ppen_quiz/index.html`;
        document.getElementById('share-text-preview').textContent = shareText;

        openModal('modal-result');
    }
};

// ==========================================================================
// 9. Helper Utility Functions & Modals
// ==========================================================================
function openModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.remove('hidden');
}

function closeModal(modalId) {
    const el = document.getElementById(modalId);
    if (el) el.classList.add('hidden');
}

function handleModalOverlayClick(e, modalId) {
    if (e.target.id === modalId) {
        closeModal(modalId);
    }
}

function restartCurrentMode() {
    closeModal('modal-result');
    if (GameState.mode === 'survival') {
        GameState.survivalLives = 3;
        GameState.survivalStreak = 0;
        UIRenderer.updateHUD();
        nextQuestion();
    } else if (GameState.mode === 'timeattack') {
        GameState.taTimeRemaining = 60.0;
        GameState.taScore = 0;
        GameState.taTotal = 0;
        GameState.taStarted = false;
        GameState.taWrongStreak = 0;
        UIRenderer.updateHUD();
        nextQuestion();
    } else if (GameState.mode === 'daily') {
        showToast('⚠️ 再挑戦不可', 'デイリーチャレンジは1日1回限定です。明日また挑戦できます！', false, 2500);
        UIRenderer.showDailyResultModal(StorageManager.data.stats.dailyHistory[GameState.dailyDateStr] || {
            score: GameState.dailyAnswers.filter(Boolean).length,
            total: 5,
            answers: GameState.dailyAnswers,
            date: GameState.dailyDateStr
        });
    } else {
        nextQuestion();
    }
}

let currentAchieveFilter = 'all';

function setAchieveFilter(filter) {
    currentAchieveFilter = filter;
    document.querySelectorAll('.achieve-filter-tabs .group-tab').forEach(tab => {
        tab.classList.toggle('active', tab.id === `achieve-tab-${filter}`);
    });
    UIRenderer.renderAchievementsList();
}

function setCollectionGroup(group) {
    collectionCurrentGroup = group;
    collectionCurrentPage = 1;
    document.querySelectorAll('.group-tab:not(.achieve-filter-tabs .group-tab)').forEach(tab => {
        tab.classList.toggle('active', tab.dataset.group === group);
    });
    UIRenderer.renderCollection();
}

function handleCollectionFilterChange() {
    collectionCurrentPage = 1;
    UIRenderer.renderCollection();
}

function changeCollectionPage(delta) {
    collectionCurrentPage += delta;
    UIRenderer.renderCollection();
    const modalBody = document.querySelector('#modal-collection .modal-body');
    if (modalBody) modalBody.scrollTop = 0;
}

function showToast(title, message = '', isAchievement = false, duration = 3000) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const item = document.createElement('div');
    item.className = `toast-item ${isAchievement ? 'toast-achievement' : ''}`;
    item.innerHTML = `
        <span class="material-symbols-rounded toast-icon">${isAchievement ? 'military_tech' : 'info'}</span>
        <div class="toast-body">
            <div class="toast-title">${title}</div>
            ${message ? `<div class="toast-msg">${message}</div>` : ''}
        </div>
    `;

    container.appendChild(item);

    setTimeout(() => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(-10px)';
        setTimeout(() => item.remove(), 300);
    }, duration);
}

function copyShareText() {
    const text = document.getElementById('share-text-preview').textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showToast('📋 クリップボードにコピーしました！', '', false, 2000);
        }).catch(() => {
            fallbackCopy(text);
        });
    } else {
        fallbackCopy(text);
    }
}

function fallbackCopy(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    document.body.appendChild(textarea);
    textarea.select();
    try {
        document.execCommand('copy');
        showToast('📋 クリップボードにコピーしました！', '', false, 2000);
    } catch (err) {
        showToast('コピーに失敗しました', '', false, 2000);
    }
    document.body.removeChild(textarea);
}

function shareToX() {
    const text = document.getElementById('share-text-preview').textContent;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
}

function setAnswerMode(mode) {
    answerMode = mode;
    document.getElementById('mode-choice').classList.toggle('active', mode === 'choice');
    document.getElementById('mode-input').classList.toggle('active', mode === 'input');

    const optionsGrid = document.getElementById('options-grid');
    const inputSection = document.getElementById('input-section');

    if (mode === 'choice') {
        optionsGrid.classList.remove('hidden');
        inputSection.classList.add('hidden');
    } else {
        optionsGrid.classList.add('hidden');
        inputSection.classList.remove('hidden');

        const inputField = document.getElementById('answer-input');
        inputField.value = '';
        inputField.disabled = false;
        inputField.style.borderColor = 'var(--glass-border)';
        inputField.style.background = 'var(--input-bg)';
        document.getElementById('btn-submit-answer').disabled = false;
        inputField.focus();
    }
}

function submitInputAnswer() {
    const inputField = document.getElementById('answer-input');
    const selectedType = inputField.value.trim();
    if (!selectedType) return;

    inputField.disabled = true;
    document.getElementById('btn-submit-answer').disabled = true;

    checkAnswer(selectedType, null);
}

function toggleSettingsDropdown() {
    const dropdown = document.getElementById('settings-dropdown');
    if (dropdown) dropdown.classList.toggle('hidden');
}

function setScope(scope) {
    StorageManager.data.settings.scope = scope;
    StorageManager.save();
    nextQuestion();
}

function setSoundEnabled(enabled) {
    StorageManager.data.settings.soundEnabled = enabled;
    StorageManager.save();
    if (enabled) SoundManager.playCorrect();
}

function getDisplayKoppen(code) {
    if (StorageManager.data.settings.scope === 'highschool') {
        return highSchoolKoppenMap[code] || code;
    }
    return code;
}

function applyTheme(theme) {
    const htmlEl = document.documentElement;
    if (theme === 'light') {
        htmlEl.classList.add('theme-light');
        htmlEl.classList.remove('theme-dark');
    } else if (theme === 'dark') {
        htmlEl.classList.add('theme-dark');
        htmlEl.classList.remove('theme-light');
    } else {
        htmlEl.classList.remove('theme-light', 'theme-dark');
    }

    if (chartInstance && currentQuestion) {
        setTimeout(() => renderChart(currentQuestion), 50);
    }
}

function setTheme(theme) {
    StorageManager.data.settings.theme = theme;
    StorageManager.save();
    applyTheme(theme);
}

function confirmResetData() {
    if (confirm('成績・図鑑制覇状況・実績データをすべてリセットしますか？\n（安全のため直前の全データがローカルバックアップに保存されます）')) {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) localStorage.setItem('koppen_quiz_data_v1_pre_reset_backup', raw);
        } catch (e) {}
        StorageManager.resetAllData();
        AchievementManager.updateBadgeCounter();
        showToast('🔄 データを初期化しました', '直前データはバックアップ退避されました', false, 2500);
        toggleSettingsDropdown();
        nextQuestion();
    }
}

// ==========================================================================
// 8. Update & Version System
// ==========================================================================
const UPDATE_HISTORY = [
    {
        version: 'v1.5.1',
        date: '2026-09-07',
        badge: '最新アップデート',
        title: 'タイムアタックに連続不正解ペナルティ（時間減少）を導入',
        highlights: [
            '⏱️ <strong>連続ミス・ペナルティ</strong>: タイムアタック中に2問連続で不正解すると <strong>-3秒</strong>、3問連続以上で <strong>-5秒</strong> のペナルティが発生するように改善！',
            '🔊 <strong>警告サウンド & HUDバッジ</strong>: ペナルティ発生時の効果音と、HUDに連続ミス警告表示を追加しました。'
        ]
    },
    {
        version: 'v1.5.0',
        date: '2026-09-07',
        badge: '大型アップデート',
        title: '専門28区分限定の実績10種追加 & 自動更新・データ保全の徹底強化',
        highlights: [
            '🏆 <strong>全50実績へ拡張</strong>: 出題範囲「専門28区分」限定で挑める超難関シークレット実績10種を新規追加！',
            '🛡️ <strong>データ保全多重防御</strong>: 万が一のデータ消失を防ぐ自動バックアップ機構 & 手動バックアップ（JSONエクスポート／インポート）機能搭載',
            '⚡ <strong>PWA自動アップデート</strong>: 最新版コードが自動で素早く適用されるシームレス更新に対応',
            '📜 <strong>アップデート情報UI</strong>: いつでも更新内容や過去の履歴をアプリ内から閲覧可能に'
        ]
    },
    {
        version: 'v1.4.0',
        date: '2025-06-15',
        badge: '機能拡張',
        title: '気候図鑑・統計アナリティクス & 苦手特訓モードの強化',
        highlights: [
            '📖 世界の気候図鑑（コレクション）機能の追加',
            '📊 区分別正答率・回答スピード等の詳細統計グラフ機能',
            '🎯 苦手区分を優先出題する苦手特訓モードの追加'
        ]
    },
    {
        version: 'v1.0.0',
        date: '2025-01-01',
        badge: '正式リリース',
        title: 'Climate Challenge リリース',
        highlights: [
            '🌍 気象庁（JMA）ClimatView世界気候データを用いた雨温図クイズ',
            '⚔️ サバイバル・タイムアタック・デイリーチャレンジ等の多彩なモード搭載'
        ]
    }
];

function openUpdatesModal() {
    renderUpdatesTimeline();
    openModal('modal-updates');
}

function renderUpdatesTimeline() {
    const container = document.getElementById('updates-timeline');
    if (!container) return;
    container.innerHTML = UPDATE_HISTORY.map(update => `
        <div class="update-card ${update.version === APP_VERSION ? 'latest-update' : ''}">
            <div class="update-card-header">
                <div class="update-version-tag">
                    <span class="version-num">${update.version}</span>
                    <span class="version-badge">${update.badge}</span>
                </div>
                <span class="update-date">${update.date}</span>
            </div>
            <h3 class="update-title">${update.title}</h3>
            <ul class="update-highlights">
                ${update.highlights.map(h => `<li>${h}</li>`).join('')}
            </ul>
        </div>
    `).join('');
}

function checkForAppUpdate() {
    if ('serviceWorker' in navigator) {
        showToast('🔄 アップデート確認中...', '最新バージョンを確認しています', false, 1500);
        navigator.serviceWorker.getRegistration().then(reg => {
            if (reg) {
                reg.update().then(() => {
                    setTimeout(() => {
                        showToast('✅ 最新状態です', `現在のバージョンは最新 (${APP_VERSION}) です`, false, 2500);
                    }, 1000);
                }).catch(err => {
                    console.error('Update check failed:', err);
                    showToast('⚠️ 確認エラー', 'オフラインまたは通信に失敗しました', true);
                });
            } else {
                showToast('ℹ️ 最新バージョン', `現在のバージョン: ${APP_VERSION}`, false, 2000);
            }
        });
    } else {
        showToast('ℹ️ 最新バージョン', `現在のバージョン: ${APP_VERSION}`, false, 2000);
    }
}

function checkAppVersionNotification() {
    const lastSeen = StorageManager.data.lastSeenVersion;
    if (lastSeen !== APP_VERSION) {
        StorageManager.data.lastSeenVersion = APP_VERSION;
        StorageManager.save();
        
        setTimeout(() => {
            showToast(
                '🚀 ' + APP_VERSION + ' へアップデート！',
                '新実績10種追加 & 自動更新に対応しました。<br><a href="#" onclick="openUpdatesModal(); return false;" style="color:var(--accent);text-decoration:underline;font-weight:bold;">更新内容を見る</a>',
                false,
                7000
            );
        }, 1200);
    }
}

function getTodayDateString() {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash |= 0;
    }
    return hash;
}

function mulberry32(a) {
    return function() {
        let t = (a += 0x6D2B79F5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

