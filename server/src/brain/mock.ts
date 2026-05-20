import type { DjResponse } from "../types.js";

const TAIWAN_NIGHT: DjResponse = {
  say: `懂，今晚想被歌声接住，不想被算法推着走。你刚说的我都听见了——我们慢慢放，放一首你能跟着呼吸的歌。`,
  play: [
    {
      query: "张悬 - 喜欢",
      intro:
        "接下来这首张悬的《喜欢》。吉他进来很轻，像有人坐在你旁边不说话。选它是因为你说想安静——这首歌不会催你振作，只会陪你把节奏放慢。",
    },
  ],
  reason: "用户需要陪伴感；张悬是核心品味，深夜慢歌",
  segue: "",
};

const TAIWAN_QINGFENG: DjResponse = {
  say: `吴青峰这条线啊，从苏打绿到他自己，声音一直是那种「明明很亮，却让你想哭」的类型。你如果想听他的，我给你放一首大家最熟、但耐听的。`,
  play: [
    {
      query: "苏打绿 - 小情歌",
      intro:
        "这首《小情歌》，苏打绿、吴青峰。副歌你大概会跟着哼，但今晚不用唱出来，听就好。我选它是因为你想听台湾、听熟悉的温柔，而不是陌生的刺激。",
    },
  ],
  reason: "吴青峰 / 苏打绿关联",
  segue: "",
};

const TAIWAN_YUSHENG: DjResponse = {
  say: `张雨生。你会提到他，说明今晚情绪够真。我不给你最炸的那首，给你一首能放进心里的。`,
  play: [
    {
      query: "张雨生 - 大海",
      intro:
        "《大海》。张雨生。很多人以为它只有高潮，其实前奏进来的时候最狠——你会想起很多事。此刻放它，是因为你需要一种被理解的浓烈，而不是空洞的嗨。",
    },
  ],
  reason: "张雨生核心品味",
  segue: "",
};

const ANPU: DjResponse = {
  say: `安溥。也就是你说的那个世界里，长大之后仍然诚实的人。我们放一首她后来时期的，词更像现在的你。`,
  play: [
    {
      query: "安溥 - 最好的时光",
      intro:
        "安溥，《最好的时光》。不是催你感恩，是告诉你——你经历过的好的坏的，都算数。这首歌适合你现在这种想聊聊、又不想被评判的时刻。",
    },
  ],
  reason: "安溥 / 张悬延续",
  segue: "",
};

const DEFAULT: DjResponse = {
  say: `我在。你想聊什么、想听谁，都可以。你爱的那几个台湾名字——张悬、张雨生、安溥、吴青峰——都在我这儿，随时给你切。`,
  play: [
    {
      query: "张悬 - 宝贝",
      intro:
        "先放一首张悬《宝贝》，当今晚的开场。很短，很软，像电台刚亮起的那盏灯。你不需要回应我，听着就好。",
    },
  ],
  reason: "Default Taiwan taste greeting",
  segue: "",
};

export async function askMock(userMessage: string): Promise<DjResponse> {
  const text = userMessage;
  const lower = text.toLowerCase();

  if (/张悬|anpu|安溥|deserts/i.test(text)) return TAIWAN_NIGHT;
  if (/吴青峰|青峰|苏打绿|sodagreen/i.test(text)) return TAIWAN_QINGFENG;
  if (/张雨生|yu sheng/i.test(text)) return TAIWAN_YUSHENG;
  if (/安溥/i.test(text)) return ANPU;
  if (/台湾|台语|华语|chen qi|陈绮贞|告五人|卢广仲|田馥甄|魏如萱/i.test(text)) {
    return {
      ...TAIWAN_NIGHT,
      say: `台湾这条线很长。今晚先从你最熟的名字里挑一首，其他的我们慢慢聊、慢慢切。`,
    };
  }
  if (/chill|放松|安静|舒缓|累|疲惫/.test(lower)) return TAIWAN_NIGHT;
  if (/播放|play|来首|放/.test(lower)) {
    const cleaned = text.replace(/播放|play|来首|放/gi, "").trim();
    if (cleaned) {
      return {
        say: `好，你点了「${cleaned}」。我找找看——不管是不是名单里的，只要适合今晚我就给你放。`,
        play: [
          {
            query: cleaned.includes(" - ") ? cleaned : `${cleaned}`,
            intro: `这首按你的点名来。我不多解释风格了，你比我都清楚。专心听前奏就好。`,
          },
        ],
        reason: "User requested specific track",
        segue: "",
      };
    }
  }

  return {
    ...DEFAULT,
    say: `${text.length > 2 ? `嗯，${text.slice(0, 60)}。` : ""}${DEFAULT.say}`,
  };
}
