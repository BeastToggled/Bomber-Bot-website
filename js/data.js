/* BomberBot v22 — command data
   Featured = the panels arranged along the spine.
   Directory = the full command index (mirrors /help). */

export const FEATURED = [
  { c: 'presence', cat: 'Selfbot Control', d: 'Spoof any of 25,000+ games. Rich presence, premade presets, full control.' },
  { c: 'gen', cat: 'Image & Media', d: 'Generate images from a stack of sources, straight into the channel.' },
  { c: 'vclag', cat: 'Selfbot Control', d: 'Lag a voice call by flipping its region. Chaos, on demand.' },
  { c: 'valorant', cat: 'Valorant', d: 'Player profiles, recent matches and live match scoreboards.' },
  { c: 'snipe', cat: 'Selfbot Control', d: 'Recover deleted and edited messages before they vanish.' },
  { c: 'sclone', cat: 'Server Tools', d: 'Clone a server from selfbot source data — channels, roles, the lot.' },
  { c: '911', cat: 'Special Features', d: 'Emergency animation sequence. You will know when to use it.' },
  { c: 'ttv', cat: 'Selfbot Control', d: 'Read messages and DMs aloud, and play audio attachments via TTS.' },
  { c: 'everyone', cat: 'Social & Friends', d: 'Mention every member in the server through your selfbot.' },
  { c: 'giveawaysniper', cat: 'Special Features', d: 'Toggle the sniper. Whitelist and blacklist modes included.' },
  { c: 'imagegen', cat: 'Image & Media', d: 'Prompt an AI image model without ever leaving Discord.' },
  { c: 'badge', cat: 'Selfbot Control', d: 'Farm Game Time, Game Variety and Streaming profile badges.' },
  { c: 'spam', cat: 'Messaging', d: 'Flood a message through your selfbot. Use responsibly-ish.' },
  { c: 'weather', cat: 'Web & Search', d: 'Live conditions and a forecast for any city on earth.' },
  { c: 'virustotal', cat: 'Web & Search', d: 'Scan files and hashes against 70+ antivirus engines.' },
  { c: 'currency', cat: 'Finance', d: 'Convert between currencies using live exchange rates.' },
  { c: 'translate', cat: 'Language & Text', d: 'Translate anything into English in a single command.' },
  { c: 'ocr', cat: 'Image & Media', d: 'Extract text from an image, then translate it on the spot.' },
  { c: 'geoguess', cat: 'Web & Search', d: 'Gemini AI guesses where on earth a photo was taken.' },
  { c: 'vgif', cat: 'Image & Media', d: 'Video to GIF, with optional trimming baked in.' },
  { c: 'cloud', cat: 'Cloud Storage', d: 'Save and manage links on BomberBot\'s own storage.' },
  { c: 'tictactoe', cat: 'Games & Fun', d: 'Challenge someone to a button-driven tic-tac-toe duel.' },
  { c: 'self', cat: 'Selfbot Control', d: 'Start, stop and restart your selfbot session.' },
  { c: 'core', cat: 'Special Features', d: 'Bot health, API status and live core telemetry.' },
];

export const DIRECTORY = [
  {
    name: 'Games & Fun',
    items: [
      ['8ball', 'Ask the magic 8-ball a question'],
      ['dice', 'Roll a custom dice'],
      ['dsize', 'Shows a person\'s duck size'],
      ['fortune', 'Get a fortune cookie message'],
      ['howgay', 'Shows how gay a user is in %'],
      ['tictactoe', 'Play tic-tac-toe game'],
    ],
  },
  {
    name: 'User Info',
    items: [
      ['banner', 'Show a user\'s profile banner'],
      ['convert', 'Convert a user to their ID, or an ID to a user'],
      ['info', 'View user information'],
      ['pfp', 'Show a user\'s profile picture'],
      ['itoken', 'Get information about a Discord token'],
    ],
  },
  {
    name: 'Selfbot Control',
    items: [
      ['alt', 'Add or remove an alt self-bot account'],
      ['device', 'Get someone\'s device info via their selfbot'],
      ['selfdevice', 'Choose which devices your selfbot appears on'],
      ['self', 'Control your selfbot (start/stop/restart)'],
      ['cancel', 'Cancel an ongoing selfbot task'],
      ['presence', 'Set rich presence, spoof 25,000+ games, or browse presets'],
      ['autoafk', 'Configure automatic AFK status for your selfbot'],
      ['autodelete', 'Toggle auto-deletion of selfbot messages'],
      ['badge', 'Farm Game Time, Game Variety and Streaming badges'],
      ['first', 'Get the first message ever sent in this channel'],
      ['order', 'Use your next command on one of your alts'],
      ['snipe', 'View deleted and edited messages'],
      ['vclag', 'Lag a voice call by changing regions'],
      ['ttv', 'Read messages/DMs and play audio attachments via TTS'],
      ['vc', 'Join or leave a voice channel'],
    ],
  },
  {
    name: 'Social & Friends',
    items: [
      ['friend', 'Manage your friends'],
      ['forward', 'Forward DMs and user mentions to a user'],
      ['forward_stop', 'Stop forwarding messages'],
      ['dmarchive', 'Archive DM messages from your selfbot'],
      ['everyone', 'Mention every member in the server via selfbot'],
      ['react', 'Auto-react to a user\'s messages with an emoji'],
    ],
  },
  {
    name: 'Messaging',
    items: [
      ['spam', 'Spam a message through your selfbot'],
      ['delete', 'Delete your messages in this channel'],
      ['purge', 'Clear chat by sending blank lines'],
      ['typing', 'Toggle the typing indicator via selfbot'],
    ],
  },
  {
    name: 'Timers & Wishes',
    items: [
      ['timer start', 'Start a session timer'],
      ['timer stop', 'Stop a running session timer or countdown'],
      ['timer list', 'List your active timers and countdowns'],
      ['timer countdown', 'Start a countdown that notifies you'],
      ['wish send', 'Send a delayed message through your selfbot'],
      ['wish list', 'List your pending wishes'],
      ['wish cancel', 'Cancel a pending wish'],
    ],
  },
  {
    name: 'Cloud Storage',
    items: [['cloud', 'Save and manage cloud links using BomberBot\'s storage']],
  },
  {
    name: 'Image & Media',
    items: [
      ['caption', 'Add a caption to an image, GIF, or video'],
      ['ocr', 'Extract text from an image and translate it'],
      ['fap', 'Sends a smooth animated message'],
      ['ffap', 'Sends a quick single-pass animated message'],
      ['gen', 'Generate images from various sources'],
      ['gif', 'Convert an image to GIF'],
      ['image', 'Search Bing Images with pagination'],
      ['imagegen', 'Generate an image using AI'],
      ['tts', 'Convert text to speech'],
      ['trim', 'Trim a video to a specific duration'],
      ['vgif', 'Convert a video to GIF with optional trimming'],
      ['sbubble', 'Add a speech bubble to an image, GIF, or video'],
      ['achievement', 'Generate a Minecraft achievement'],
    ],
  },
  {
    name: 'Web & Search',
    items: [
      ['define', 'Get the meaning/definition of a word'],
      ['download', 'Download media from a link'],
      ['geoguess', 'Use Gemini AI to guess an image\'s location'],
      ['ipinfo', 'Get information about an IP address'],
      ['minecraft', 'Get Minecraft player info'],
      ['virustotal', 'Analyze a file with VirusTotal'],
      ['surl', 'Shorten a URL using is.gd'],
      ['weather', 'Get live weather and a forecast for any city'],
    ],
  },
  {
    name: 'Finance',
    items: [
      ['currency', 'Convert between currencies (e.g. INR to USD)'],
      ['rates', 'Show popular exchange rates for a base currency'],
      ['crypto', 'Get a crypto price and convert it to any currency'],
    ],
  },
  {
    name: 'Language & Text',
    items: [
      ['amb', 'Make text ambiguous with invisible characters'],
      ['mock', 'Convert text to mOcKiNg format'],
      ['reverse', 'Reverse input text'],
      ['reversetranslate', 'Translate text to a specified language'],
      ['translate', 'Translate text to English'],
    ],
  },
  {
    name: 'Special Features',
    items: [
      ['911', 'Emergency animation sequence'],
      ['aibot', 'Toggle AI chat mode and manage mood'],
      ['ask', 'Chat with Gemini AI'],
      ['giveawaysniper', 'Toggle the sniper and manage whitelist/blacklist modes'],
      ['about', 'Get information about BomberBot'],
      ['core', 'View bot health and API status'],
      ['ping', 'Check bot latency'],
      ['calc', 'Interactive calculator with buttons'],
      ['todo', 'Manage your todos'],
      ['help', 'View all available commands'],
    ],
  },
  {
    name: 'Server Tools',
    items: [
      ['onlineusers', 'Check online self-bots connected to the API'],
      ['sbanner', 'Show the server banner'],
      ['sicon', 'Show the server icon'],
      ['sinfo', 'Show current server info'],
      ['sclone', 'Clone a server using selfbot source data'],
    ],
  },
  {
    name: 'Valorant',
    items: [['valorant', 'Look up a player\'s profile, recent matches and scoreboard']],
  },
  {
    name: 'Admin Commands',
    items: [
      ['restart', 'Admin-only: Restart the bot'],
      ['reload', 'Admin-only: Reload any file or config'],
      ['whitelist', 'Manage the bot access whitelist'],
      ['cmdvisibility', 'Set command replies to private or public'],
    ],
  },
];

export const TOTAL_COMMANDS = DIRECTORY.reduce((n, g) => n + g.items.length, 0);
export const TOTAL_GROUPS = DIRECTORY.length;
