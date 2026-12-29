// The emojis offered in the list. Any other one can be typed or pasted in.
module.exports = `
🚀 rocket launch|🦊 fox|🛒 shopping cart shop store|🏷️ price tag sale|💰 money bag finance|💳 card payment|🏦 bank|📈 chart up stocks analytics|📊 bar chart dashboard|🧾 receipt invoice
🎮 game controller|🕹️ joystick arcade|🎲 dice board game|🏎️ racing car|🏁 finish flag race|🏆 trophy|⚽ football soccer|🏀 basketball|🎯 target goal|🧩 puzzle extension plugin
🔮 crystal ball|⭐ star|🌟 glowing star|✨ sparkles ai|🌙 moon|☀️ sun weather|🪐 planet space|🌌 galaxy|🌍 globe world|🌈 rainbow
💻 laptop|🖥️ desktop computer|📱 phone mobile app|⌨️ keyboard|🖱️ mouse|🤖 robot bot ai|🧠 brain|⚙️ gear settings|🔧 wrench tool|🛠️ tools
🧪 test tube experiment|🔬 microscope science|🧬 dna|💡 light bulb idea|🔌 plug api|🔋 battery|📡 satellite|🗄️ cabinet database|💾 floppy save|📦 package box
🔒 lock security|🔑 key|🛡️ shield|🔔 bell|📅 calendar|⏰ alarm clock|⏱️ stopwatch|📌 pin|📍 location map|🗺️ map
📝 memo notes|📚 books docs|📖 book|📰 news|✉️ mail|💬 chat message|📣 megaphone marketing|🔍 search|🔗 link|🗂️ folders
🎨 palette design art|🖌️ brush|✏️ pencil|📐 ruler|🖼️ picture frame|📷 camera photo|🎬 film video|▶️ play|🎵 music|🎧 headphones|🎤 microphone|🎸 guitar
🏠 house home|🏢 office|🏭 factory|🏥 hospital health|🏫 school|🏨 hotel|⛺ tent|🏝️ island|🏔️ mountain|🌋 volcano
🚗 car|🚌 bus|🚚 truck delivery|🚲 bicycle|✈️ plane travel|🚢 ship docker|🚂 train rails|🚁 helicopter|🛸 ufo|⚓ anchor
🍕 pizza|🍔 burger|🍣 sushi|🍎 apple|🍋 lemon|🍓 strawberry|🥑 avocado|🌶️ chili|🍞 bread|🍪 cookie|🍩 donut|☕ coffee java|🍺 beer|🍷 wine
🐶 dog|🐱 cat|🦁 lion|🐯 tiger|🐻 bear|🐼 panda|🐸 frog|🐵 monkey|🦄 unicorn|🐝 bee|🦋 butterfly|🐞 ladybug bug|🐢 turtle|🐍 snake python|🦀 crab rust|🐙 octopus|🐳 whale docker|🐬 dolphin|🦈 shark|🦖 dinosaur|🐘 elephant php postgres|🐧 penguin linux|🦉 owl|🦜 parrot|🐦 bird
🌱 seedling plant|🌳 tree|🌵 cactus|🍀 clover luck|🌸 blossom|🌹 rose|🌻 sunflower|🍁 maple leaf|🍄 mushroom|🌊 wave water
🔥 fire hot|⚡ lightning fast|❄️ snowflake|💧 drop|💎 gem ruby|👑 crown|🎁 gift|🎉 party|🎈 balloon|💣 bomb
❤️ red heart|🧡 orange heart|💛 yellow heart|💚 green heart|💙 blue heart|💜 purple heart|🖤 black heart
🔴 red circle|🟠 orange circle|🟡 yellow circle|🟢 green circle|🔵 blue circle|🟣 purple circle|⚪ white circle
😀 smile|😎 cool sunglasses|🤓 nerd|🥳 party face|👻 ghost|💀 skull|👽 alien|👾 monster invader|🎃 pumpkin|🧙 wizard|🥷 ninja|👀 eyes|💪 strong gym|✅ done check|❌ cross|⚠️ warning
`.trim().split(/[|\n]/).map((entry) => {
  const at = entry.indexOf(' ');
  return { emoji: entry.slice(0, at), words: entry.slice(at + 1) };
});
