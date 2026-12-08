const lessons = [
  {
    id:"rainforest", image:"hero", title:"雨林奇遇记", en:"Into the Rainforest", place:"亚马孙雨林", region:"AMAZON", kind:"自然观察", color:"green",
    intro:"走进亚马孙雨林，用英语发现藏在树梢的动物。", goal:"用 I can see… 说说你在雨林里看到了什么。", line:"I can see a bird in the tree.", zh:"我看见树上有一只鸟。",
    words:[["bird","鸟"],["tree","树"],["wing","翅膀"]], task:"指着图里的鸟，把你看见的东西告诉同伴。", model:"I can see a bird.", modelZh:"我看见一只鸟。",
    question:"同伴问你看见了什么。哪一句能告诉他，你看见树上有一只鸟？", options:["I can see a tree.","I can see a bird in the tree.","I can see a bus."], answer:1, hint:"bird 是鸟，in the tree 表示在树上。", stamp:"leaf"
  },
  {
    id:"london",image:"london",title:"伦敦街头漫步",en:"A Walk in London",place:"英国 · 伦敦",region:"LONDON",kind:"城市漫游",color:"blue",
    intro:"在伦敦街头找一找红色巴士，听懂它要去哪里。",goal:"用 Where is…? 问路，用 by 说位置。",line:"The bus stop is by the clock tower.",zh:"公交车站就在钟楼旁边。",
    words:[["bus stop","公交车站"],["clock tower","钟楼"],["street","街道"]],task:"假装你要搭乘巴士，向同伴问问公交车站在哪里。",model:"Where is the bus stop?",modelZh:"公交车站在哪里？",
    question:"同伴告诉你：The bus stop is by the clock tower. 你应该去哪里等车？",options:["去钟楼旁边","去早餐铺里","去桥下面"],answer:0,hint:"by 在这句话里表示“在……旁边”。",stamp:"bus"
  },
  {
    id:"market",image:"market",title:"早餐铺的小顾客",en:"At the Breakfast Stall",place:"中国 · 早餐街",region:"CHINA",kind:"生活对话",color:"red",
    intro:"去街边早餐铺，试着用英语点一份热腾腾的早餐。",goal:"用 I'd like… 和 please 礼貌点餐。",line:"I'd like a steamed bun, please.",zh:"我想要一个包子，谢谢。",
    words:[["steamed bun","包子"],["soy milk","豆浆"],["egg","鸡蛋"]],task:"你想喝豆浆。把包子换成豆浆，试着向店主点单。",model:"I'd like some soy milk, please.",modelZh:"我想要一些豆浆，谢谢。",
    question:"你想礼貌地点一个鸡蛋，会怎么说？",options:["I can see an egg.","Where is my egg?","I'd like an egg, please."],answer:2,hint:"点餐时，可以从 I'd like… 开始，最后说 please。",stamp:"cup"
  },
  {
    id:"safari",image:"safari",title:"草原动物观察员",en:"On Safari",place:"非洲 · 稀树草原",region:"SAVANNA",kind:"自然观察",color:"gold",
    intro:"寻找金色草原里的长颈鹿，描述它最特别的地方。",goal:"用 It has… 描述动物的身体特征。",line:"The giraffe has a long neck.",zh:"长颈鹿有一条长长的脖子。",
    words:[["giraffe","长颈鹿"],["neck","脖子"],["leg","腿"]],task:"假装同伴没看见长颈鹿，用一句英语描述它的长腿。",model:"It has long legs.",modelZh:"它有长长的腿。",
    question:"怎样用英语告诉同伴，长颈鹿的脖子很长？",options:["It has long legs.","It has a long neck.","It has small wings."],answer:1,hint:"neck 指脖子，long 表示长的。",stamp:"sun"
  }
];
