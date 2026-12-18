export default {
  openHint: 'Opens the detailed guide for this exercise',
  close: 'Close guide',
  back: 'Back to the workout',
  eyebrow: 'Exercise guide',
  muscles: 'Main muscles',
  equipment: 'Equipment',
  phases: {
    start: 'Starting position',
    movement: 'Movement',
    finish: 'End position',
  },
  photoA11y: 'Photo: {{exercise}}, {{phase}}',
  noGuide: 'There is no detailed guide for this exercise yet.',
  sections: {
    steps: 'Step by step',
    posture: 'Posture',
    breathing: 'Breathing',
    mistakes: 'Common mistakes',
    fix: 'How to avoid it:',
    safety: 'Safety',
    easier: 'Easier variations for beginners',
  },
  equipmentItems: {
    barbell: 'Barbell and plates',
    dumbbells: 'Dumbbells',
    bench: 'Flat bench',
    rack: 'Squat rack with safety bars',
  },
  exercises: {
    squat: {
      steps: [
        'Set the bar in the rack just below shoulder height, step under it and rest it on your upper back, not on your neck.',
        'Grip the bar slightly wider than shoulder width, lift it out and take two or three small steps back.',
        'Stand with your feet hip- to shoulder-width apart, toes turned slightly out.',
        'Start by bending at the hips and knees together: sit back and down, knees moving in the direction of your toes.',
        'Go down until your thighs are about parallel to the floor, or as far as your back stays straight.',
        'Push the floor away with your whole foot and stand back up with a straight back.',
      ],
      posture: 'Chest up, back neutral (not rounded), eyes forward. Knees follow your feet and your heels stay on the floor.',
      breathing: 'Take a deep breath into your belly and brace your core before going down. Breathe out on the way up, after the hardest part.',
      mistakes: [
        { mistake: 'Knees cave inwards.', fix: 'Push your knees out over your toes and reduce the weight.' },
        { mistake: 'Heels lift off the floor.', fix: 'Keep your weight on the whole foot; squat less deep if needed.' },
        { mistake: 'Lower back rounds at the bottom.', fix: 'Only go as deep as your back stays neutral, and brace your core.' },
      ],
      safety: [
        'Set the safety bars of the rack just below your lowest point.',
        'Start with an empty bar and only add weight with good technique.',
        'Stop if you feel knee or lower back pain.',
      ],
      easier: [
        'Bodyweight squat, sitting back onto a bench or chair.',
        'Goblet squat holding one dumbbell in front of your chest.',
      ],
    },
    bench_press: {
      steps: [
        'Lie on the bench with your eyes under the bar and your feet firmly on the floor.',
        'Pull your shoulder blades back and down; your head, shoulders and hips stay on the bench.',
        'Grip the bar slightly wider than shoulder width and lift it out over your shoulders with straight arms.',
        'Lower the bar slowly to your lower chest, elbows at about 45 to 70 degrees from your body.',
        'Press the bar back up over your shoulders until your arms are straight, then put it back in the rack.',
      ],
      posture: 'Shoulder blades stay pulled back and down, wrists straight above the elbows, hips stay on the bench.',
      breathing: 'Breathe in and hold it before lowering the bar; breathe out after the hardest part of the press.',
      mistakes: [
        { mistake: 'Bouncing the bar off the chest.', fix: 'Lower it slowly and pause briefly when it touches.' },
        { mistake: 'Elbows flared out at 90 degrees.', fix: 'Bring them closer to your body, about 45 to 70 degrees.' },
        { mistake: 'Hips lifting off the bench.', fix: 'Keep your feet and hips down and reduce the weight.' },
      ],
      safety: [
        'Use a spotter or safety bars with heavy weights.',
        'Always return the bar to the rack; never let it drift over your neck.',
        'Use collars on the plates.',
      ],
      easier: [
        'Push-ups, also on your knees.',
        'Dumbbell bench press with light weights.',
      ],
    },
    bent_over_row: {
      steps: [
        'Stand with your feet hip-width apart, holding a dumbbell in each hand.',
        'Bend your knees slightly and hinge forward from the hips to about 45 degrees with a straight back; the dumbbells hang below your shoulders.',
        'Pull the dumbbells towards your hips, leading with your elbows close to your body.',
        'Squeeze your shoulder blades together for a moment at the top.',
        'Lower slowly until your arms are straight; your upper body does not move.',
      ],
      posture: 'Neutral spine (head in line with it), upper body hinged from the hips, knees slightly bent, core braced.',
      breathing: 'Breathe out as you pull, breathe in as you lower.',
      mistakes: [
        { mistake: 'Swinging with the upper body.', fix: 'Use less weight and keep the same body angle throughout.' },
        { mistake: 'Rounded back.', fix: 'Hinge from the hips, chest forward, and brace your core.' },
        { mistake: 'Shoulders shrugging up to the ears.', fix: 'Pull your shoulder blades back and down and drive your elbows towards your hips.' },
      ],
      safety: [
        'With lower back pain, switch to a supported variation.',
        'Start light and use a slow, controlled tempo.',
      ],
      easier: [
        'One-arm row supported on a bench.',
        'Seated row with a resistance band.',
      ],
    },
    romanian_deadlift: {
      steps: [
        'Stand with your feet hip-width apart, holding the bar in front of your thighs with a shoulder-width grip.',
        'Bend your knees slightly and keep that angle throughout.',
        'Push your hips back and lean forward with a straight back; the bar slides down along your thighs.',
        'Go down until you feel a strong stretch in your hamstrings (usually just below the knees) while your back stays straight.',
        'Drive your hips forward and squeeze your glutes to stand back up.',
      ],
      posture: 'Neutral spine, shoulders back, the bar close to your legs, weight on the middle of the foot and the heels.',
      breathing: 'Breathe in and brace before going down; breathe out at the top.',
      mistakes: [
        { mistake: 'Rounding the back.', fix: 'Only go as low as your back stays straight.' },
        { mistake: 'Turning it into a squat by bending the knees a lot.', fix: 'Send your hips back; the knee angle barely changes.' },
        { mistake: 'The bar drifts away from the legs.', fix: 'Keep it close to your thighs and shins, shoulder blades back.' },
      ],
      safety: [
        'Start with an empty bar or a light weight.',
        'Stop with lower back or hamstring pain; do not force the depth.',
      ],
      easier: [
        'Practise the hip hinge with a stick along your back.',
        'Romanian deadlift with light dumbbells.',
      ],
    },
    lunge: {
      steps: [
        'Stand tall with a dumbbell in each hand at your sides.',
        'Take a big step forward so that both knees can bend to about 90 degrees.',
        'Lower straight down until your back knee almost touches the floor; your front knee stays above the ankle.',
        'Push off through your front heel and step back to the start.',
        'Repeat with the other leg, or do all reps on one side first.',
      ],
      posture: 'Upright upper body, shoulders back, hips facing forward; the front knee points the same way as your foot.',
      breathing: 'Breathe in on the way down, breathe out as you push back up.',
      mistakes: [
        { mistake: 'Front knee caves inwards.', fix: 'Push the knee out and reduce the weight.' },
        { mistake: 'Step too short.', fix: 'Take a longer step so the knee does not travel far past the toes.' },
        { mistake: 'Leaning forward.', fix: 'Keep your upper body upright and your eyes forward.' },
      ],
      safety: [
        'Hold on to something for balance if needed.',
        'With knee pain, reduce the depth.',
        'Do it on a non-slip surface.',
      ],
      easier: [
        'Static split squat without weights (down and up in place).',
        'Reverse lunge while holding on to support.',
      ],
    },
    shoulder_press: {
      steps: [
        'Stand with your feet hip-width apart, dumbbells at shoulder height, palms facing forward.',
        'Brace your core and glutes so your lower back does not arch.',
        'Press the dumbbells straight up until your arms are almost straight above your head.',
        'At the top the dumbbells are above your head and your head stays neutral.',
        'Lower the dumbbells slowly back to shoulder height.',
      ],
      posture: 'Ribs down, core braced, wrists straight above the elbows, elbows slightly in front of the body.',
      breathing: 'Breathe out as you press, breathe in as you lower.',
      mistakes: [
        { mistake: 'Arching the lower back.', fix: 'Brace your core and glutes, use less weight, or press seated.' },
        { mistake: 'Using the legs for momentum.', fix: 'Keep your legs still; only the arms work.' },
        { mistake: 'Elbows too far back or out to the sides.', fix: 'Keep the elbows slightly in front of your body.' },
      ],
      safety: [
        'With shoulder pain, reduce the range of motion or the weight.',
        'Do not press behind your head.',
        'Start with light weights.',
      ],
      easier: [
        'Seated dumbbell press with back support.',
        'One-arm press with a light dumbbell.',
      ],
    },
  },
};
