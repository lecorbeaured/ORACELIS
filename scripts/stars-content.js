// Copy for the month star (character, the inner self) and the behavior star (energetic, the outer style).
// Built into api/_ki-stars-data.json by scripts/build-stars-data.js. No em or en dashes.
module.exports = {
  character: {
    1: { inner: 'Inside, you feel things quietly and deeply. You process by turning ideas over, usually alone, and your first instinct is to sense the mood of a room before you act.', needs: 'Time alone to think, and one person you can be fully honest with.', stress: 'You go silent, replay conversations, and let small worries grow.' },
    2: { inner: 'Inside, you are caring and steady. Your instinct is to help, to finish what others leave undone, and to keep the peace.', needs: 'To feel useful and appreciated, and routines that feel safe.', stress: 'You overgive, say yes too fast, and resent it later without saying so.' },
    3: { inner: 'Inside, you are quick and spirited. New ideas light you up, and your first instinct is to act now and sort out the details afterward.', needs: 'Fresh starts, movement, and room to say what you think.', stress: 'You get restless or sharp, start more than you finish, and push for speed.' },
    4: { inner: 'Inside, you are sensitive to people and atmosphere. You want everyone to get along, and you often weigh many sides before settling on one.', needs: 'Gentle contact with people, variety, and time to decide without pressure.', stress: 'You hesitate, scatter your energy, and avoid hard conversations.' },
    5: { inner: 'Inside, you feel intensely and all in. You hold strong views about how things should go, and you rarely do anything halfway.', needs: 'Real responsibility, respect, and a say in the decisions that affect you.', stress: 'You dig in, take control, or swing between everything and nothing.' },
    6: { inner: 'Inside, you hold high standards. You feel responsible, you want to do the right thing, and your instinct is to take charge when things drift.', needs: 'Clear principles, recognition for effort, and a sense of order.', stress: 'You turn critical of yourself and others, and find it hard to ask for help.' },
    7: { inner: 'Inside, you are warm, playful, and drawn to enjoyment. You want life to feel good, and you meet people with charm and humor.', needs: 'Pleasure, good company, and rewards that follow hard work.', stress: 'You chase comfort, spend or snack to soothe yourself, and dodge unpleasant tasks.' },
    8: { inner: 'Inside, you are steady and determined. You change your mind slowly, and when you do, it tends to be for good.', needs: 'Time to move at your own pace, and a stable base to build from.', stress: 'You turn stubborn, shut down, and hold on to things after they stop serving you.' },
    9: { inner: 'Inside, you are vivid and passionate. You feel moods strongly, see through pretense quickly, and want your life to mean something.', needs: 'Meaning, recognition, and regular rest to cool down.', stress: 'You flare up, burn hot, and then crash.' },
  },
  energetic: {
    1: { outer: 'Others see someone calm, reserved, and a little mysterious. You listen more than you talk, and you rarely force your way into a conversation.', misread: 'Distant or unsure, when you are simply observing.', tip: 'Say your view out loud sooner. Your insight is worth more than your silence.' },
    2: { outer: 'Others see someone dependable and modest. You come across as helpful, patient, and easy to approach.', misread: 'Someone with no preferences, who will always say yes.', tip: 'State what you want in plain words, and let a no stand.' },
    3: { outer: 'Others see someone lively, direct, and quick off the mark. You bring energy into a room and speak before you have polished the thought.', misread: 'Impatient or blunt, when you are just moving fast.', tip: 'Pause before you announce a plan, and ask what others think first.' },
    4: { outer: 'Others see someone friendly, adaptable, and good with words. You smooth over tension and keep conversations moving.', misread: 'Someone with no firm opinion, because you are so flexible.', tip: 'Commit to a decision and tell people it is final.' },
    5: { outer: 'Others see someone with presence. You draw attention without trying, and people expect you to take the lead.', misread: 'Intimidating, or as someone who wants control.', tip: 'Invite others in before you decide, so your strength feels like leadership and not pressure.' },
    6: { outer: 'Others see someone capable and composed. You come across as authoritative, principled, and serious about doing things properly.', misread: 'Cold or judging, when you are only being careful.', tip: 'Lead with warmth, then standards. A smile changes how your feedback lands.' },
    7: { outer: 'Others see someone charming, relaxed, and fun to be around. You make people laugh and make social moments easy.', misread: 'Casual about things that matter a great deal to you.', tip: 'Show your serious side on purpose, so people see your depth.' },
    8: { outer: 'Others see someone solid and unhurried. You look like the person who can be counted on in a crisis.', misread: 'Stubborn or uninterested, when you are simply quiet.', tip: 'Explain your reasons. A few words keep people with you.' },
    9: { outer: 'Others see someone bright and expressive. You stand out, and your opinions and style are easy to notice.', misread: 'Always confident and always on, when you also need rest.', tip: 'Let people see the calm side too, and protect your downtime.' },
  },
  // How the month star's element relates to the year star's element.
  blend: {
    same: 'Your inner life and your core nature share an element, so what you feel and who you are point the same way. That gives you consistency, and it can also double your blind spots.',
    feeds: 'Your inner life feeds your core nature. Your instincts tend to support who you are and give you fuel when you need it.',
    fed: 'Your core nature feeds your inner life. You give a lot of yourself to your feelings, and you do best when you rest instead of pouring out more.',
    controls: 'Your inner life presses on your core nature. Your instincts can pull against what you know you want, which becomes growth when you listen to both.',
    controlled: 'Your core nature steers your inner life. You can master your reactions, but be careful not to override feelings that need a hearing.',
  },
  // How the behavior star's element relates to the year star's element.
  mask: {
    same: 'How you come across matches who you are, so people tend to understand you quickly.',
    feeds: 'Your outer style supports your core. How you act tends to help you become more fully yourself.',
    fed: 'Your core feeds your outer style. You put real energy into how you show up, so watch for tiredness behind the polish.',
    controls: 'Your outer style presses against your core. You may act in ways that cost you energy, so check that your behavior still fits who you are.',
    controlled: 'Your core steers your outer style. You control the face you show, which helps at work but can hide what you really need.',
  },
};
