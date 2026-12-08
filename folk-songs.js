// EFDSS's primary-school resource pairs each Liam Robinson vocal recording with a lyric sheet.
// The links open the publisher's edition. No lyric timings are supplied for these recordings.
(() => {
  const source = "https://www.folkengland.org/vwml?catid=55&id=3278&view=article";
  const audio = "assets/folk/";
  const booklet = "https://media.efdss.org/resourcebank/docs/RB208FolkSongAndDanceInPrimarySchools-LiamRobinson.pdf";

  globalThis.folkSongs = [
    {
      id: "bread-song",
      title: "Would You Like to Know How Bread Is Made?",
      url: audio + "RB997HowBreadIsMade-LiamRobinson.mp3",
      source,
      lyricsLink: booklet + "#page=9",
      goal: "听听小麦如何变成面包，试着用 first、then 和 finally 复述其中三个步骤。",
      lines: []
    },
    {
      id: "jolly-miller",
      title: "The Jolly Miller of Marton",
      url: audio + "RB998JollyMiller-LiamRobinson.mp3",
      source,
      lyricsLink: booklet + "#page=7",
      goal: "留意 farmer、miller 和 baker 的工作，用英语说说这三个人怎样合作。",
      lines: []
    },
    {
      id: "turpin-hero",
      title: "Turpin Hero",
      url: audio + "RB1500TurpinHero-LiamRobinson.mp3",
      source,
      lyricsLink: booklet + "#page=6",
      goal: "听辨骑马赶路的两个人，找出他们分别把钱藏在哪里，再讲讲故事中的误会。",
      lines: []
    }
  ];
})();
