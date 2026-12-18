export const GUIDE_PHASES = ['start', 'movement', 'finish'];

const TORSO = 11;
const THIGH = 8;
const SHIN = 6;
const FOOT = 3.5;
const UPPER_ARM = 5;
const FOREARM = 4;

const body = (shoulder, hip, knee, ankle, toe) => ({
  points: [shoulder, hip, knee, ankle, toe],
  widths: [TORSO, THIGH, SHIN, FOOT],
});
const leg = (hip, knee, ankle, toe) => ({ points: [hip, knee, ankle, toe], widths: [THIGH, SHIN, FOOT] });
const arm = (shoulder, elbow, wrist) => ({ points: [shoulder, elbow, wrist], widths: [UPPER_ARM, FOREARM] });

const standingFront = [
  { points: [[50, 37], [50, 58]], widths: [TORSO + 3] },
  { points: [[42, 39], [58, 39]], widths: [UPPER_ARM + 1] },
  { points: [[46, 58], [45, 77], [45, 94]], widths: [THIGH, SHIN] },
  { points: [[54, 58], [55, 77], [55, 94]], widths: [THIGH, SHIN] },
];

export const EXERCISE_GUIDES = {
  squat: {
    equipment: ['barbell', 'rack'],
    photoPhase: 'finish',
    phases: {
      start: {
        floor: 90, head: [55, 11], barbell: [45, 18],
        limbs: [body([51, 20], [50, 44], [51, 66], [50, 88], [58, 90]), arm([51, 20], [41, 27], [45, 19])],
      },
      movement: {
        floor: 90, head: [60, 25], barbell: [47, 30],
        limbs: [body([53, 33], [41, 58], [58, 70], [50, 88], [58, 90]), arm([53, 33], [43, 39], [47, 31])],
      },
      finish: {
        floor: 90, head: [67, 41], barbell: [53, 44],
        limbs: [body([59, 48], [38, 70], [61, 69], [50, 88], [58, 90]), arm([59, 48], [49, 53], [53, 45])],
      },
    },
  },
  bench_press: {
    equipment: ['barbell', 'bench', 'rack'],
    photoPhase: 'start',
    phases: {
      start: {
        floor: 90, bench: { x1: 18, x2: 66, y: 72 }, head: [22, 63], barbell: [31, 34],
        limbs: [body([30, 66], [56, 66], [74, 60], [77, 88], [84, 90]), arm([30, 66], [31, 50], [31, 36])],
      },
      movement: {
        floor: 90, bench: { x1: 18, x2: 66, y: 72 }, head: [22, 63], barbell: [37, 44],
        limbs: [body([30, 66], [56, 66], [74, 60], [77, 88], [84, 90]), arm([30, 66], [40, 57], [37, 46])],
      },
      finish: {
        floor: 90, bench: { x1: 18, x2: 66, y: 72 }, head: [22, 63], barbell: [40, 54],
        limbs: [body([30, 66], [56, 66], [74, 60], [77, 88], [84, 90]), arm([30, 66], [44, 66], [40, 56])],
      },
    },
  },

  bent_over_row: {
    equipment: ['dumbbells'],
    photoPhase: null,
    phases: {
      start: {
        floor: 90, head: [69, 29], dumbbells: [[61, 62]],
        limbs: [body([61, 34], [40, 50], [53, 68], [50, 88], [58, 90]), arm([61, 34], [61, 47], [61, 60])],
      },
      movement: {
        floor: 90, head: [69, 29], dumbbells: [[59, 57]],
        limbs: [body([61, 34], [40, 50], [53, 68], [50, 88], [58, 90]), arm([61, 34], [55, 45], [59, 55])],
      },
      finish: {
        floor: 90, head: [69, 29], dumbbells: [[55, 52]],
        limbs: [body([61, 34], [40, 50], [53, 68], [50, 88], [58, 90]), arm([61, 34], [49, 41], [55, 50])],
      },
    },
  },
  romanian_deadlift: {
    equipment: ['barbell'],
    photoPhase: 'movement',
    phases: {
      start: {
        floor: 90, head: [51, 11], barbell: [57, 47],
        limbs: [body([50, 20], [50, 46], [51, 67], [50, 88], [58, 90]), arm([50, 20], [53, 32], [56, 44])],
      },
      movement: {
        floor: 90, head: [66, 24], barbell: [58, 57],
        limbs: [body([59, 30], [40, 48], [53, 68], [50, 88], [58, 90]), arm([59, 30], [59, 42], [58, 54])],
      },
      finish: {
        floor: 90, head: [71, 41], barbell: [59, 70],
        limbs: [body([63, 44], [36, 50], [54, 68], [50, 88], [58, 90]), arm([63, 44], [62, 56], [60, 67])],
      },
    },
  },
  lunge: {
    equipment: ['dumbbells'],
    photoPhase: 'finish',
    phases: {
      start: {
        floor: 90, head: [51, 11], dumbbells: [[54, 47]],
        limbs: [body([50, 20], [50, 44], [50, 66], [50, 88], [58, 90]), arm([50, 20], [52, 32], [54, 44])],
      },
      movement: {
        floor: 90, head: [51, 22], dumbbells: [[50, 58]],
        backLimbs: [leg([50, 55], [42, 75], [28, 84], [35, 90])],
        limbs: [body([50, 31], [50, 55], [67, 64], [71, 88], [79, 90]), arm([50, 31], [50, 43], [50, 55])],
      },
      finish: {
        floor: 90, head: [51, 32], dumbbells: [[50, 68]],
        backLimbs: [leg([50, 65], [45, 86], [25, 84], [32, 90])],
        limbs: [body([50, 41], [50, 65], [71, 66], [71, 88], [79, 90]), arm([50, 41], [50, 53], [50, 65])],
      },
    },
  },

  shoulder_press: {
    equipment: ['dumbbells'],
    photoPhase: null,
    phases: {
      start: {
        floor: 96, head: [50, 25], dumbbells: [[34, 32], [66, 32]],
        limbs: [...standingFront, arm([42, 39], [34, 47], [34, 35]), arm([58, 39], [66, 47], [66, 35])],
      },
      movement: {
        floor: 96, head: [50, 25], dumbbells: [[36, 18], [64, 18]],
        limbs: [...standingFront, arm([42, 39], [32, 33], [36, 21]), arm([58, 39], [68, 33], [64, 21])],
      },
      finish: {
        floor: 96, head: [50, 25], dumbbells: [[40, 11], [60, 11]],
        limbs: [...standingFront, arm([42, 39], [40, 27], [40, 14]), arm([58, 39], [60, 27], [60, 14])],
      },
    },
  },
};

export function getExerciseGuide(exerciseId) {
  return EXERCISE_GUIDES[exerciseId] || null;
}
