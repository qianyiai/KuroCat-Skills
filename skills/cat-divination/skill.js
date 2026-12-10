(() => {
  "use strict";

  const blockReadings = [
    { title: "阴筊", message: "暂未答允，不妨先缓一缓。" },
    { title: "圣筊", message: "表示答允。" },
    { title: "笑筊", message: "暂未表态，可以把问题问得更明确些。" },
  ];

  const fortuneLots = [
    ["静候花开", "花有自己的时辰。手边能浇的一点水，今天就浇下去。"],
    ["小步向前", "路远的时候，先走到看得见的那盏灯下。"],
    ["风来有信", "把藏在心里的话说清楚，才有人知道如何回应。"],
    ["窗下有光", "留一会儿给喜欢的事，就像猫把午后的窗台留给太阳。"],
    ["且听雨声", "烦乱时先放下手里的事，听一会儿雨，再回来看看。"],
    ["一爪留白", "日程里留一点空处，才容得下临时遇见的好事。"],
    ["慢火煮茶", "需要时间的事，别反复揭盖。做完眼前这一程，耐心等一等。"],
    ["绕树寻路", "遇见走不通的地方，可以先看看侧面有没有一条小路。"],
    ["灯暖归家", "想念谁，就捎一句问候。短短一行也能让人心里一暖。"],
    ["轻舟过桥", "把要做的事分成几段，先完成手上这一段。"],
    ["踏雪留痕", "抬头看远路之前，回头看看自己已经走了多远。"],
    ["晚风歇脚", "忙完一段就好好歇一会儿。月亮也有在云里休息的时候。"],
    ["晨雁向南", "有了想去的地方，就挑一个能出发的日子。"],
    ["一叶知秋", "留意最近反复出现的小变化，它们也值得记下来。"],
    ["庭前扫叶", "收拾房间时，看看久放未用的东西有没有新的去处。"],
    ["雨后见虹", "忙完一件事，留点时间庆祝。吃顿喜欢的饭也好。"],
    ["门边留灯", "有人第一次赴约，可以提前告诉对方哪条路最好找。"],
    ["桥头相逢", "听完对方的话，再说自己的想法。"],
    ["花枝入瓶", "找一件自己喜欢的小物摆在桌上，抬眼就能看见。"],
    ["新纸落墨", "想法还不完整，也可以先写在纸上。"],
    ["小炉烤栗", "动手之前，问问做过的人有哪些地方值得留心。"],
    ["旧书重翻", "翻几页以前喜欢的书，看看哪句话还能让你停下来。"],
    ["灯前缝衣", "发现一个小疏漏，当下能补的就补上。"],
    ["隔竹闻声", "见到老相识，也可以问问对方最近过得怎样。"],
    ["柳下分荫", "今天若有余力，就给身边忙碌的人搭把手。"],
    ["午后梳毛", "腾出一点时间打理自己，像猫梳毛一样慢慢来。"],
    ["野果初尝", "换一条平时没走过的路，看看沿途有什么新店。"],
    ["松间听风", "两条路都走得通时，选自己更愿意走久一点的。"],
    ["纸鸢乘风", "找一件容易收尾的小事，试试那个一直想用的新办法。"],
    ["瓦上听雪", "暂时决定不了，就定个时间再来想这件事。"],
    ["小桌添凳", "顺手多泡一杯茶，邀身边有空的人一起坐一会儿。"],
    ["隔叶闻香", "有个细节说不清楚时，举一个亲身遇过的例子。"],
    ["池边观鱼", "朋友有烦心事，先问问对方想聊聊，还是想有人陪。"],
    ["屋檐滴水", "有件事连续几天都做得顺手，值得把这个习惯留下。"],
    ["远山入画", "手头若有几件要紧事，挑一件今天最想推进的。"],
    ["山路有亭", "路过一处好景，记下这个地方，改天带朋友再来。"],
    ["旧盆新芽", "捡起从前的爱好时，可以从最熟悉的那部分开始。"],
    ["青苔石阶", "走到不熟悉的路段，多看两步再迈脚。"],
    ["晚潮退去", "着急时可以先把消息写好，等平静下来再读一遍。"],
    ["浅溪见石", "一件事迟迟定不下来，先写清楚自己最在意什么。"],
    ["杏花满径", "遇见一件让你高兴的小事，可以把经过讲给朋友听。"],
    ["细火煨汤", "答应一件事之前，先看看自己能留出多少时间。"],
    ["纸灯初亮", "有人帮了你，道谢时也说说对方帮在了哪儿。"],
    ["霜松挺立", "眼下腾不出空时，可以直接告诉对方自己何时方便。"],
    ["竹影移窗", "看看早晚哪段时间更清静，把最费心的事留到那时做。"],
    ["一绳收结", "给快做完的事留一点收尾时间，再去忙下一件。"],
    ["荷叶承露", "听见真诚的夸奖，可以点点头，好好收下。"],
    ["梅香入袖", "今天若听到一首喜欢的曲子，可以把名字记下来。"],
    ["并肩过桥", "独自做着吃力的事，可以请人一起分担。"],
    ["冬炉新炭", "给明天备好一件用得上的东西，再安心收工。"],
  ];

  function castBlocks() {
    const leftFlat = Math.random() < 0.5;
    const rightFlat = Math.random() < 0.5;
    const reading = blockReadings[Number(leftFlat) + Number(rightFlat)];

    return {
      ...reading,
      detail: `左杯${leftFlat ? "平面" : "凸面"} · 右杯${rightFlat ? "平面" : "凸面"}`,
    };
  }

  function drawLot() {
    const index = Math.floor(Math.random() * fortuneLots.length);
    const [title, message] = fortuneLots[index];
    const number = String(index + 1).padStart(2, "0");
    return { detail: `第 ${number} 签`, title, message };
  }

  const methods = {
    blocks: { action: "掷一次", repeat: "再掷一次", read: castBlocks },
    lots: { action: "抽一签", repeat: "再抽一签", read: drawLot },
  };

  const action = document.getElementById("action");
  const perform = document.getElementById("perform");
  const reading = document.getElementById("reading");
  const resultDetail = document.getElementById("result-detail");
  const resultTitle = document.getElementById("result-title");
  const resultMessage = document.getElementById("result-message");
  let method;

  for (const input of document.querySelectorAll('input[name="method"]')) {
    input.addEventListener("change", () => {
      method = methods[input.value];
      reading.hidden = true;
      perform.textContent = method.action;
      action.hidden = false;
    });
  }

  perform.addEventListener("click", () => {
    const { detail, title, message } = method.read();
    resultDetail.textContent = detail;
    resultTitle.textContent = title;
    resultMessage.textContent = message;
    reading.hidden = false;
    perform.textContent = method.repeat;
  });
})();
