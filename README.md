Warning: truncated output (original token count: 12177)
Total output lines: 202

# KuroCat Skills���ٷ���Դ���ܿ⣩

> **�ٷ���վ**��[https://kurocat.org/skills/](https://kurocat.org/skills/)��������ðվ `kurocat.net`��
> **�ͻ������ֿ�**��[https://github.com/qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) �� ���ھ��� [https://cnb.cool/kurocat/KuroCat](https://cnb.cool/kurocat/KuroCat)
> **���ڶ������ܿ⣨��Ѷ�� CNB��**��[https://cnb.cool/kurocat/KuroCat-Skills](https://cnb.cool/kurocat/KuroCat-Skills)

������ **KuroCat ����С��è** �Ĺٷ����ż��ֿܲ⡣�����ϼܼ��ܾ� **100% Դ�빫��������ơ�������ǿɳ�������**��ͬʱ֧�ֱ��������淨�뾭������ȫ�Žӵ��������ܣ���ȫ������˫è/��è��������

## ��ȫ����˽��ŵ

1. **ǿɳ�����**�����������ڶ��� `<iframe sandbox="allow-scripts">`���� `allow-same-origin`���У��޷����������������ġ�Tauri IPC ���û����̡�
2. **�ܿ������밲ȫ���**��֧��ͨ�� KuroCat ������ȫ�Žӽ���ȫ��ս����˫è/��è��������������������ǿ�ơ�������������������ͬʱ CI ���Զ�ɨ�������ƹ�����˽��δ֪�����Լ� `eval`��`new Function` ��Σ�յ��á�
3. **�㰴�����ݼ�¼**��ͳ���༼��ֻ�ܶ�ȡ Rust �ں��������ÿСʱ���־ۺ������ʱ����**�����Ӵ��κΰ����ַ��������򴰿ڱ���**��
4. **SHA-256 ǿУ�� + ��Դ����**���ͻ��˰�װ�����루�� `KCS-DAILY-STATS`��ʱ�Զ��� `kurocat.org �� ��Ѷ�� CNB ���ھ��� �� GitHub Raw` ������ȡ����У�� `registry.json` �е� SHA-256 ��ϣ��

## ����¼���ܣ��� 72 �

| ���� | ������ | �汾 / API | ˵�� | ���� | Դ�� |
| --- | --- | --- | --- | --- | --- |
| ?? �������˴��� (`cat-todo`) | `KCS-CAT-TODO` | v1.1.0 �� API v4 | �ٷ���Ʒ��ʽ�������˴��죺ʵʱ 3D ����è����Ƥ���㳡�Զ���è�� 3D ���Σ��Ǳ߸����գ����צ��֧������ϰ�ߡ��ش�����Сè���ݴ߰� + è�� Dock ���Ƚ��ҡ�ȫ�������ʵè������ק����/�Ǳ��ö����¶��������������˳�ͼ/Markdown �ձ����� | ǫһ | [skills/cat-todo](skills/cat-todo) |
| ??? ��è�ɳ� (`cat-box-gp`) | `KCS-CAT-BOX-GP` | v1.0.4 �� API v3 | �ٷ���Ʒ�� 3D WebGL Ư�ƾ��ٴ�����5 �󾭵��������� + Blender 3D ����ս���� + ������ + 460 km/h CWW ���� + 5 ��ԭ���������ص�̨�뱾�ظ赥��֧�� 1+3 ���� AI �� 2�C4 è����쭳� | ǫһ | [skills/cat-box-gp](skills/cat-box-gp) |
| ?? ��è������ (`cat-doudizhu`) | `KCS-CAT-DOUDIZHU` | v1.0.3 �� API v3 | �ٷ���Ʒ 3 èͬ�����䶷������1 ������ / 2 è�� AI / 3 èȫ���� / 4 è��ս������׼��������У�顢����ը�����������λ�ͨèè��Ǯ������ʼ 10,000 / <1,000 ��ȼý𣬴�������ֲ��ɳ�ֵ�һ�����ȫ��èè������ | ǫһ | [skills/cat-doudizhu](skills/cat-doudizhu) |
| ?? ��è�齫 (`cat-mahjong`) | `KCS-CAT-MAHJONG` | v1.0.3 �� API v3 | �ٷ���Ʒ 4 èͬ�� 6 ģʽ�齫������Ѫս/Ѫ���ɺ�/��������/�㶫�Ƶ���/�ձ���ֱ/������ڣ���֧�� 1�C4 è�����Զ��� AI�������㷬��ʾ����ͨèè��Ǯ������������ֲ��ɳ�ֵ�һ����� 6 ģʽ/ȫ������ | ǫһ | [skills/cat-mahjong](skills/cat-mahjong) |
| ?? ��è�走 (`cat-guandan`) | `KCS-CAT-GUANDAN` | v1.0.3 �� API v3 | �ٷ���Ʒ���������� 108 �� 2v2 �走�����ҷ����䡢ͬ��˳ѹ��ը���ӷ������������ A �ش��������������ƣ���֧�� 1�C4 è������������ͨèè��Ǯ������������ֲ��ɳ�ֵ�һ�����ȫ������ | ǫһ | [skills/cat-guandan](skills/cat-guandan) |
| ?? ��Ѽè �� ��˼��è���� (`ielts-cat`) | `KCS-IELTS-CAT` | v1.0.1 �� API v3 | ��������Сè���ԵĴ�������˼�ʻ��ѧ�ݣ�֧�ֶ�����/������������ק�ƶ���˫������è�ԣ������� 7,298 ��˼�ּ��ʿ⣨CC BY 4.0����FSRS v4.5 ����ظ���ȫ�����/A��Z ˳���л�������/��д/ͬ���滻/�ﾳ�������͡����������ֲ�������19 ������ͼ������������������ʵ��è�俾Ѽ��ǩ���� | ǫһ | [skills/ielts-cat](skills/ielts-cat) |
| ?? �����Ƶ������� (`cream-flight`) | `KCS-CREAM-FLIGHT` | v1.0.1 �� API v3 | ���� ���㹲�����ֻ�� `stage-overlay` ͸��˫�˷����壨��Ȧ 12 ���ݸ�˫�񱳰���9 �����ߡ��ƶ����š���ǩģʽ�������������ƣ������� 1.0.0 ͬ���뵥�� AI | ���� | [skills/cream-flight](skills/cream-flight) |
| ?? ѩ��˫è��ѩ�˱���ս (`snowman-guard`) | `KCS-SNOWMAN-GUARD` | v1.0.0 �� API v3 | ���� С��������ѩԭ˫èѩ��������ʤ��˫����ظ�վ��ֻѩ�ˣ���ʵèצ������ѩ�����;á��Ѻ����ݡ�֧��ä��ֱƥ��ѩ�� AI ���� | С�� | [skills/snowman-guard](skills/snowman-guard) |
| ?? ˫è������ (`dual-jungle-chess`) | `KCS-DUAL-JUNGLE` | v1.0.2 �� API v3 | ���� ���ﹲ�������� 7��9 ���������壨�����ͬ���ɻ��ԡ�����Ӿ��ʨ�����ӡ���������Ѩ����˫����ʵèצ���ӡ�֧�ֻ��廻�ȡ�ä��ֱƥ���������� AI����/�е�/������ | ���� | [skills/dual-jungle-chess](skills/dual-jungle-chess) |
| ? ˫è������ (`dual-gomoku`) | `KCS-DUAL-GOMOKU` | v1.0.6 �� API v3 | ���� @YuanXia119 ������540��540 ����˫�� + 220��248 ������С��������������ϰ��αװ��ȫ��λ�Զ����봰��/ƫ�ü��䡢˫����ʵ 2D/3D �ֱ� 1:1 ������ä��ֱƥ | YuanXia119 | [skills/dual-gomoku](skills/dual-gomoku) |
| ?? ˫è�㻭�Ҳ� (`dual-sketch`) | `KCS-DUAL-SKETCH` | v2.0.2 �� API v3 | ���� @lvboy1 & ���󹲴���3 �غ�˫è���ᣬ�ʿ� 180 �� 12 ѡ 1 + �������ɻ�˫ģʽһ���л�����èצ�ձ�ͬ����֧��ä��ֱƥ�뵥�� 24 ����ʻ� | lvboy & ���� | [skills/dual-sketch](skills/dual-sketch) |
| ?? ˫è�ڰ� (`dual-billiards`) | `KCS-DUAL-BILLIARDS` | v1.0.2 �� API v3 | ���� ��һ��������3D �ɰ��������򷿡������ͣ��׼ + ������������èצ�ոˡ�ʵ¼̨����Ч�������ڰ˹���ä��ֱƥ�뵥�� AI | ��һ�� | [skills/dual-billiards](skills/dual-billiards) |
| ?? ˫è���� (`dual-xiangqi`) | `KCS-DUAL-XIANGQI` | v1.0.5 �� API v3 | ���� ¹̨�󹲴�����׼ 9��10 �й����壬˫����ʵèצ�������ӡ�������˧����/�������򡢻�������뻻���ؿ���֧��ä��ֱƥ�뵥�� AI | ¹̨�� | [skills/dual-xiangqi](skills/dual-xiangqi) |
| ? ˫è�������� (`dual-chess`) | `KCS-DUAL-CHESS` | v1.0.1 �� API v3 | ���� ��С�ǹ��������� FIDE ����������壨������λ/��·��/���䣩+ 5 ѡ 3 è�似�ܡ�Elo ���λ��ʱ����èצ���ӡ�ä��ֱƥ�뵥�� AI | ��С�� | [skills/dual-chess](skills/dual-chess) |
| ?? èè 2048 (`cat-2048`) | `KCS-CAT-2048` | v1.0.0 �� API v3 | ���������Աߵ�͸�� 2048��ί��Сèһ·�ϳɴ����� 2048������è��צ�ﲦ����è���������㡸��æ���䵭��͸ | ����С��ʺ�� | [skills/cat-2048](skills/cat-2048) |
| ?? ���﷨�� (`meow-french`) | `KCS-MEOW-FRENCH` | v1.0.0 �� API v3 | ���������Եķ�������ƴдС���ã����� A1�CB2 480 �ʡ�����������ʾ��13 ��������������������̹��Ҽ�����æ��͸�� 30 ��� | ����֥ʿ (ZekeLin) | [skills/meow-french](skills/meow-french) |
| ?? ����ȫ��ս�� (`daily-typing-report`) | `KCS-DAILY-STATS` | v1.2.1 �� API v1 | Ĭ��ȫ�����������ʱ��˫�񣨵��è�ѿɿ��Է�ʵʱ/Ƥ�������������룩+ 9 ��ÿ��ר���ƺ� + 24 Сʱƽ��������ʵ��è��ս��ͼ��֧���°�򿨣������Զ��������ذ� | ǫһ | [skills/daily-typing-report](skills/daily-typing-report) |
| ? èè������ (`cat-cafe`) | `KCS-CAT-CAFE` | v1.0.2 �� API v1 | �޷����� 3D ͸��ľ�ʰ�̨ȫ�Զ��ֳ壬ȫ�� 12 ���ص�����ר�������ɷŴ��ֻ棬�����Զ���������� | ǫһ | [skills/cat-cafe](skills/cat-cafe) |
| ?? ����˹��è (`cat-tetris`) | `KCS-CAT-TETRIS` | v1.0.0 �� API v2 | 22 ֻ�ٷ���Ƥ���㳡��ѡè�����巽�顢��������������С�SRS ��ǽ��ת����ʵ CC0 è���������Ч�������������� | ǫһ | [skills/cat-tetris](skills/cat-tetris) |
| ?? è�����̺ (`cat-loaf-puzzle`) | `KCS-CAT-LOAF` | v1.0.1 �� API v2 | 22 ֻ�ٷ���Ƥ���㳡��ѡè���������ƴͼ��4 ������ 24 ������è̺���½ڶ����ݽ���������ʵ CC0 è�������ϳ��������������� | ǫһ | [skills/cat-loaf-puzzle](skills/cat-loaf-puzzle) |
| ?? ���չ��� (`salary-report`) | `KCS-SALARY` | v2.6.1 �� API v2 | ���������˳�ֿ�������׬����ʲô | mizyukuatu | [skills/salary-report](skills/salary-report) |
| ?? èè��ˮ (`water-reminder`) | `KCS-WATER-REMIND` | v1.2.0 �� API v2 | è������������ˮ�����ǽ��ȡ��㱭�����Ȳ����͸�һ�������һ�� | ��˧ | [skills/water-reminder](skills/water-reminder) |
| ? �°൹��ʱ (`work-countdown`) | `KCS-WORK-COUNTDOWN` | v1.4.1 �� API v1 | �����°໹�ж�ã�һ�ۿ��壬֧��������ҷ����ڼ��յ���ʱ��2026�C2035�����Ŀ���Ƥ����˫��/����/��С�ܡ���ݷ����������ˮ���� | ���� (Hxc0815) | [skills/work-countdown](skills/work-countdown) |
| ?? �ü��ɾͻ���ǽ (`key-badges`) | `KCS-KEY-BADGES` | v2.2.0 �� API v2 | ��ͭ����˵����ʮ��ö���µ����������ǽ | ���� | [skills/key-badges](skills/key-badges) |
| ?? è�䷬���� (`tomato-clock`) | `KCS-TOMATO-CLOCK` | v1.2.0 �� API v2 | רע 25 ���ӣ��ش��ճ���è������һ�ֽ���èè����ð�ݣ��Զ��ν� 5 ������Ϣ | ���� | [skills/tomato-clock](skills/tomato-clock) |
| ?? ���㵹��ʱ (`slack-countdown`) | `KCS-SLACK-COUNTDOWN` | v1.2.0 �� API v1 | �����°໹�ж�ã�˳�����������������Ǯ����ȷ���� | ���� | [skills/slack-countdown](skills/slack-countdown) |
| ?? ��ˮ�������� (`hydration-reminder`) | `KCS-HYDRATE` | v1.1.0 �� API v1 | 20 ����Ʒ + ��ˮ����¼ + ��ˮ�������ѣ�֧����ɫ���⣬èè����� | Yus. | [skills/hydration-reminder](skills/hydration-reminder) |
| ?? �ǹ쵯��̨ 2.0 (`starlight-pinball`) | `KCS-STARLIGHT-PINBALL` | v1.1.0 �� API v1 | �����Ծʵʱ�������� �� 4������ �� 8��������� �� ʵ�������ǻ�������ս�������� | NanamiAshimato (nix18) | [skills/starlight-pinball](skills/starlight-pinball) |
| ?? èè���м� (`travel-cat`) | `KCS-TRAVEL-CAT` | v2.0.0 �� API v2 | ������ȥ��һ�ˣ�34 �ǵ�ͼǽ������Ƭ�ϼ�����Ȼعˡ�;��������浵���뵼��������ǰĿ�ĵ����������� | ���� | [skills/travel-cat](skills/travel-cat) |
| ?? èè��ֵ��� (`cat-vitals`) | `KCS-CAT-VITALS` | v1.1.0 �� API v2 | ��ʳ�����顢���������������ֻ����Ъһ��ͻ�Ѫ | ���� | [skills/cat-vitals](skills/cat-vitals) |
| ?? è���ֶ� (`cat-band`) | `KCS-CAT-BAND` | v1.0.0 �� API v2 | ��ĵ桢ɨ�������ң�16 ���Ļ��Զ����࣬è���Ա߸��Ž��໶�� | ���޽��� | [skills/cat-band](skills/cat-band) |
| ?? è����� �� ��� (`cat-bianzhong`) | `KCS-CAT-BIANZHONG` | v2.2.0 �� API v2 | ����С�ֹ��������ʮ�����ӣ����ֳ�����˫�������� | �������� | [skills/cat-bianzhong](skills/cat-bianzhong) |
| ?? èè�����嵥 (`cat-memo`) | `KCS-CAT-MEMO` | v1.0.0 �� API v2 | ǳɫ������ + ��������è������ͷ��ð�ݡ�è�� Dock �������ش��ճ����� | ɺ�� | [skills/cat-memo](skills/cat-memo) |
| ?? ������� (`cat-profile-card`) | `KCS-CAT-PROFILE` | v1.1.0 �� API v2 | 4 �������è��ר������ �� 16 ��ͼ�� �� ��鵵�������� | ��Сˮ | [skills/cat-profile-card](skills/cat-profile-card) |
| ? ʵʱ�����Ǳ��� (`live-typing-speed`) | `KCS-LIVE-SPEED` | v1.4.0 �� API v2 | ʵʱ / ͳ��˫ҳ���ٱ��̣�ǳ/��/����ϵͳ���⡢����/����/����/����ͼ�����Զ��幤�������ݿ��й����Ƽ�¼ʱèͷ��ð��ף�� | ��Сˮ | [skills/live-typing-speed](skills/live-typing-speed) |
| ?? èèǩͲ (`lucky-paw`) | `KCS-LUCKY-PAW` | v1.1.0 �� API v2 | ҡһҡèצ���������һǩ����ÿ��������ս�С��� | ���� | [skills/lucky-paw](skills/lucky-paw) |
| ?? èè������ (`pay-ticker`) | `KCS-PAY-TICKER` | v1.0.0 �� API v2 | �ϰൽ�°࣬�����λ������2 λС��ʵʱ������è�����Ƴ�פͬ�� | ���� | [skills/pay-ticker](skills/pay-ticker) |
| ?? èè�׿Ӵ��� (`potty-buddy`) | `KCS-POTTY-BUDDY` | v1.1.0 �� API v2 | è����ף�ÿ�˴�ӡһ��СƱ��ʱ������������н������ָ��ȫ���� | ��˧ | [skills/potty-buddy](skills/potty-buddy) |
| ??? �������ε� (`skyweave-isles`) | `KCS-SKYWEAVE-ISLES` | v1.0.0 �� API v2 | �����רע��С����Ԫ���� 2.5D ���Ǹ��յ� �� 6 ����ۺϳ� �� ��̱����������ʷ���� | NanamiAshimato (nix18) | [skills/skyweave-isles](skills/skyweave-isles) |
| ?? ���̼�¼ (`smoke-log`) | `KCS-SMOKE-LOG` | v1.0.0 �� API v2 | һ��ǳɫС����è�����̻Ҹף����½���ڼ��������ʲô�� | ��� | [skills/smoke-log](skills/smoke-log) |
| ?? èè�ؼ� (`word-tower`) | `KCS-WORD-TOWER` | v1.0.0 �� API v2 | è�������У����������ĳ�������д�ŵ��ʣ����־��������� | ���� | [skills/word-tower](skills/word-tower) |
| ?? ÿ�չ�����ǩ (`daily-work-note`) | `KCS-DAILY-NOTE` | v1.1.0 �� API v2 | �����ڼ��½���Ҫ������Ŀ��Сè���㹴��ɣ��°�ǰ������һ�� | ���� (Hxc0815) | [skills/daily-work-note](skills/daily-work-note) |
| ?? èè������ (`kuro-calc`) | `KCS-KURO-CALC` | v1.0.0 �� API v2 | ������ɫ / �װ׻�������ɫ���������� + ��ѧС��������ä��Ҳ���� | ���� (Hxc0815) | [skills/kuro-calc](skills/kuro-calc) |
| ??? ��С�ܼ����� (`biweekly-calendar`) | `KCS-BI-WEEK-CALC` | v1.0.0 �� API v1 | �趨һ�ܣ����ɲ�����������Ǵ��ܻ���С�� | ӱ�� | [skills/biweekly-calendar](skills/biweekly-calendar) |
| ?? è������ (`cat-aquarium`) | `KCS-CAT-AQUARIUM` | v1.0.0 �� API v1 | 15 �� 1�C5 ��С�㡢2D/3D ��ף�����Ͷι����ˮ��������è����� | CJP | [skills/cat-aquarium](skills/cat-aquarium) |
| ?? è��̨���� (`cat-billiards`) | `KCS-CAT-BILLIARDS` | v1.0.0 �� API v1 | ����һ����è���Ա߿�����ô�� | Ұ�� | [skills/cat-billiards](skills/cat-billiards) |
| ?? èè�鿨 (`cat-card-gacha`) | `KCS-CAT-GACHA` | v1.3.1 �� API v1 | ����С�Ҽ�������׬èצ�ң��鿨�ռ� 500 ����ʵ������ơ�10 ��ϵ�мӳɡ�ʵʱ�鵽 NEW ���ʡ�ʷʫ���ס���Ƭ�һ����ɾͻ���ǽ����ղʵ� | Big Cat Meow | [skills/cat-card-gacha](skills/cat-card-gacha) |
| ?? è��ץѼ�� (`cat-catch-duck`) | `KCS-CATCH-DUCK` | v1.0.0 �� API v1 | 30 ����г������Ѽ�ӣ�����˿���������è���ɷ���ͼ | ��� | [skills/cat-catch-duck](skills/cat-catch-duck) |
| ?? è��ʥ���� (`cat-christmas-tree`) | `KCS-CAT-XMAS-TREE` | v1.2.0 �� API v1 | 3D ѩѹʥ�����Ҽ����������� 46 �Ųʵƣ��صƻ��������� | С�� | [skills/cat-christmas-tree](skills/cat-christmas-tree) |
| ?? èèС���� (`cat-cook-pot`) | `KCS-CAT-COOK` | v1.1.0 �� API v1 | ����ץ������Ϻ��2-3 ���¹�ѡ�Ի��ιè�ɹ����Ὺ�ģ��������������� | ��� | [skills/cat-cook-pot](skills/cat-cook-pot) |
| ?? è��ռ�� (`cat-divination`) | `KCS-CAT-DIVINATION` | v1.0.0 �� API v1 | ��һ�ԹR�������ǩͲ��һ֧ǩ | Codex | [skills/cat-divination](skills/cat-divination) |
| ?? è������ (`cat-farm`) | `KCS-CAT-FARM` | v1.0.7 �� API v3 | 12 ���26 �����������������֧������/�ӽ�/�ļ��޶��������ޡ����ƶ�ģʽ���̨��ѯ�������Զ�ʹ�á�����˵�������봮��͵�˽�ˮ | IOoOI | [skills/cat-farm](skills/cat-farm) |
| ? è�������� �� ���� (`cat-gomoku`) | `KCS-CAT-GOMOKU` | v2.10.0 �� API v3 | ���� Ұ�ɹ�����˫è�������� 15 ·�����壬�������У���Ѩ / Ų�� / ���� / ���� / ���ƣ������ܾ��봿��ֿ��ֶ�ѡһ������������ۡ��¼����̲��������¡��о���ѡ�� 1080��1920 ���ᵼ�� | Ұ�� | [skills/cat-gomoku](skills/cat-gomoku) |
| ??? èè������ (`cat-gym`) | `KCS-CAT-GYM` | v1.0.0 �� API v1 | ����èϵ�˶����㣬è�������Լ������������һ�ź�����ս��ͼ | MM | [skills/cat-gym](skills/cat-gym) |
| ??? è������ (`cat-racing`) | `KCS-CAT-RACING` | v2.2.0 �� API v2 | ������������˦β˫��/����Ư�ơ���������������ط�ץ�ģ�֧�� 2D/3D ����ʵʱ���� | Thehsy | [skills/cat-racing](skills/cat-racing) |
| ? èè��ȭ (`cat-rock-paper-scissors`) | `KCS-CAT-RPS` | v1.0.0 �� API v1 | �Զ����ּ�ʤ����èè��һ��ȭ | Codex | [skills/cat-rock-paper-scissors](skills/cat-rock-paper-scissors) |
| ?? è���ǩ (`cat-sticky-notes`) | `KCS-CAT-NOTES` | v1.0.0 �� API v1 | ��ɫ��ǩֽ�������£��������èӦ��ʽ�߽У�ͷ��ð�������� | �˼������� | [skills/cat-sticky-notes](skills/cat-sticky-notes) |
| ?? �չ���ʽ (`clock-out-ritual`) | `KCS-CLOCK-OUT` | v1.0.1 �� API v1 | �������ش��ȣ����¡�д���������¡�èè�Ǳ���Ϩ�ƣ�֧��ÿ��ԭ�����Ƶ���ʱ��������� | ΰ���Vinkt | [skills/clock-out-ritual](skills/clock-out-ritual) |
| ?? ����ľ�㡤����� (`cyber-wooden-fish`) | `KCS-CYBER-WOODEN-FISH` | v1.0.0 �� API v1 | ���󶼼ǹ��£��°൹��ʱ�����ݹ��ʡ������ռ���������������ۼ���Ϊ��һҳ���ꡣ | С��� | [skills/cyber-wooden-fish](skills/cyber-wooden-fish) |
| ?? ץѼ��ץ��ֻ (`duck-ask-catch`) | `KCS-DUCK-ASK` | v1.0.0 �� API v1 | Ѽ��Χ�����èתһȦ���ʡ�ץ��ֻ����è��ڴ� 1�C5����ֻ�� 2 ��ץȫ | ��� | [skills/duck-ask-catch](skills/duck-ask-catch) |
| ?? ָ������ (`fidget-spinner`) | `KCS-FIDGET-SPINNER` | v1.1.0 �� API v1 | �϶�����ת��������Ħ����78 ö�ɾͻ��¡�ÿ����ս�������ۻ�������ս������ͼ | ���� | [skills/fidget-spinner](skills/fidget-spinner) |
| ?? è����� (`fish-pond`) | `KCS-FISH-POND` | v1.0.0 �� API v1 | ��һβС����ˮ���Σ�è��������㣬ץ��׬��ҡ�����ٶһ�������� | ���� | [skills/fish-pond](skills/fish-pond)…177 tokens truncated…������ǩ�� PNG | ��� | [skills/luck-draw-poetry](skills/luck-draw-poetry) |
| ?? �����԰ (`mimi-garden`) | `KCS-MIMI-GARDEN` | v1.0.0 �� API v1 | è���ͳ���������ֲˣ�һ�� 1~3 ���ӣ�12 ���߲� + ����/����ϡ�а� | ������ | [skills/mimi-garden](skills/mimi-garden) |
| ?? ���������� (`pixel-ball-breaker`) | `KCS-PIXEL-BREAKER` | v1.4.0 �� API v1 | 8-bit ���ص������� �� �޹ؿ�ѭ���½� + ����������ѡһ���� + 6 �����ⷽ�� + 6 �������� + 6 �ַ�����������������̨��һֻ����С��è���㰴צ�� | bbbbbbo | [skills/pixel-ball-breaker](skills/pixel-ball-breaker) |
| ?? ���ʵ��˼�ʱ�� (`salary-ticker`) | `KCS-SALARY-TICKER` | v1.0.0 �� API v1 | ÿһ�붼�ڵ��ˣ����è������Ǯ | ţ�� | [skills/salary-ticker](skills/salary-ticker) |
| ?? ����bot �� ��н��Ͱ (`toilet-slack-bot`) | `KCS-TOILET-SLACK` | v1.2.0 �� API v1 | �״���Ͱ�϶������è����ͷˢ�ֻ� + �������״̬�� + ��ǽ��ֽ + ���غϳɳ�ˮ��Ч | ���Ȱ��� | [skills/toilet-slack-bot](skills/toilet-slack-bot) |
| ?? ����ץ�� (`typing-mouse-hunt`) | `KCS-TYPING-MOUSE` | v1.0.0 �� API v1 | ���õ�ÿ���ֶ����צ������Сè��Ժ����ץסС���� | �Ѽ� | [skills/typing-mouse-hunt](skills/typing-mouse-hunt) |
| ?? Сè��ľ�� (`wooden-fish`) | `KCS-WOODEN-FISH` | v1.1.0 �� API v2 | �̱�ľ� 45�� �ӻ� + ��ʵ��è��צ��Ч �� �����ܹ��� | lex | [skills/wooden-fish](skills/wooden-fish) |
| ?? ľ����Ϣ (`quiet-woodfish`) | `KCS-WOODFISH-BREATHS` | v1.0.0 �� API v3 | ���������û� + ���趯�� + ���ֺ���������Լ 24 �룩 | Codex | [skills/quiet-woodfish](skills/quiet-woodfish) |

## ���ʹ��

1. �� KuroCat ������ **`v5.2.3+`**��
2. �� [kurocat.org/skills](https://kurocat.org/skills/) �������⼼���루���� `KCS-DAILY-STATS`����
3. �Ҽ�����Сè �� �л��� **��������** ��ǩ �� ��� **`+ ���Ӽ���`** �� ճ��������һ����װ��
4. �򿪼��ܿ��ؼ��ɳ������У���ʱ����鿴�����ɸ���ս��ͼ��

## ����Ͷ��ָ�ϣ�GitHub / ��Ѷ�� CNB ���ɣ�

֧��ͨ����������һ������Ͷ�壬��˺�����˫��ͬ�������� `kurocat.org/skills/`����Ѷ�� CNB ������ GitHub��

- **GitHub Ͷ�壨�������֣�**��Fork ���ֿ⣬�� `skills/<skill-id>/` �������ļ������� [Pull Request](https://github.com/qianyiai/KuroCat-Skills/pulls)����ֻ�д����Դ��ѹ������Ҳ����ֱ���� [Issue](https://github.com/qianyiai/KuroCat-Skills/issues)��
- **��Ѷ�� CNB Ͷ�壨����ֱ�������ӣ�**��Fork �������ܿ� [`cnb.cool/kurocat/KuroCat-Skills`](https://cnb.cool/kurocat/KuroCat-Skills) ���ύ [Pull Request](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls)������ [CNB Issues](https://cnb.cool/kurocat/KuroCat-Skills/-/issues) ���ϼ���Դ����˵����

### Ͷ������ѭ�Ĺ��������

1. **��Դ�밲ȫ���ߣ�һƱ�����**��
   - ���� MIT �ȿ�ԴЭ�飬��ֹ�ύ���������ܻ�ѹ����Ĳ��ɶ����룬����������� `README.md` ��˽˵����
   - ��ȫɳ�����У�֧�־�������ȫ�Žӣ�`KuroSkill.leaderboard.*`��`visit.coop` �ȣ�����ʵ��ȫ������ʵʱ��������ֹ�ƹ�����ֱ�ӵ��� `fetch`��`XMLHttpRequest`��`WebSocket`��`EventSource`��`sendBeacon`������ `<script|link|iframe>`��`eval`��`new Function`��`__TAURI__`��`document.cookie`��`localStorage` / `sessionStorage`��
   - `icon.svg` ��ֹ���� `<script>` �� `on*` �¼����ԣ��Ͻ���¼�������ݡ��д������յ�����/���ѣ�
   - **������Ϲ����**������¼�漰�����жĲ�/������̬�������ĳ��淨��������������**ը��/���𻨡������˿ˡ�ţţ��������ϻ��������̡�Ѻע�ȴ�С**�ȣ������Ƿ���ѣ�����ͨ�������������༼����Ϊ��������֣��Ͻ������κγ�ֵ�����֡����뻥ת���ع����������⽻�׹��ܣ����ڹ���ҳ��ʾ��ɫ���кϹ�������
2. **Ŀ¼�ṹ���������������**��
   - Ŀ¼ `skills/<skill-id>/` ������ `manifest.id` һ�£�`^[a-z0-9][a-z0-9-]{2,48}$`�������� `manifest.json`��`icon.svg`��`index.html`��`style.css`��`skill.js`��`README.md`����֧���� `index.html` ����ͬĿ¼���� `./*.js` �� `./*.css` ģ�飩��
   - ������ `code` ȫ��Ψһ������� `^KCS-[A-Z0-9-]{3,32}$`���� `KCS-DAILY-STATS`����
   - `schemaVersion: 1`��`apiVersion: 1`��`2` �� `3`��ʹ�����滥����� / ͸��ʵ����̨ / 4K-6K ���� / ˫è����Ȩ������Ϊ `apiVersion: 3` �� `minClientVersion: "5.2.7"`�������ֲ�� **[docs/API-V3.md](docs/API-V3.md)**������׼ SemVer `version` �� `minClientVersion`��
   - `index.html` ����ʽ���� `./style.css` �� `./skill.js`����������������� **10 MB**�������ܸ���洢���� **512 KB**��֧�� `media-src data: blob:` ���� WebAudio/Canvas/WebGL��֧��ȫ�� **3 �ִ�����̬��`manifest.window.mode`��**��
     - `"panel"`��Ĭ�ϱ�׼���ڣ�`240..960 �� 110..960`����
     - `"interactive"`��API v3 �������㽺�ң��̶� `340��46` ������α�� `Esc` �˳���iframe ���� `1��1`����
     - `"stage-overlay"`��API v3 + �� `pet.stage`��`220..1280 �� 160..900` ͸���ޱ߿��ö�������֧�ֶ�̬��������λ���밴�����͸�������ϽǴ�����α�� `Esc` �˳����ң���
3. **��СȨ�ް��������� 16 ������������Ž� API��`KuroSkill v3.1`��**��
   - **v3 ������̬Ȩ�ޣ�6 ���Ҫ KuroCat `v5.2.7+`����� [API v3.1 ��������ָ��](docs/API-V3.md)��**��
     - `pet.stage`��v3������ռ������̨����ѯ���/����/��Ļ���겢ƽ���ƶ����贰�ڣ��� `stage-overlay` ģʽ��֧�� `setOverlayBounds` �� `setClickThrough` ��̬͸����`Esc`/�������Զ�ǿ�˹�λ����
     - `pet.pose`��v3�������� **3D 34 ͨ������** �� **2D è������λ��/��ת/����/��ѹ/����/��������/˫צ���**��֧������ע�ӡ�����10 ��Ԥ�趯��������������̬��520ms ���Ź��Զ�������λ����
     - `pet.overlay`��v3�������� 60fps ͸����ȫ������ߣ����� `laser`/`feather`/`butterfly`/`yarn`/`fish` + `style: 'custom'` �Զ�����ͼ `<= 64KB`��֧������ `physics: 'rope'` �붺è�� `rod`��**��������ϵͳ���**���� 8 ��������Ч��
     - `pet.events`��v3�������������ü����壨�������ַ��������ַ�������è/ι��ʳ�¼���������˽״̬�仯��
     - `pet.rhythm`��v3�������� 4K��`dfjk` / `arrows`���� 6K��`sdfjkl`�����ι�����루`{ lane: 0..5, down, ts }`������ԭʼ����/�ַ���ʧ���ճ���Ӧ�������۽��Զ�������
     - `visit.coop`��v3���������������ų�����ʵ��˫��ʵʱ������Ϸ������ `<= 4KB`��`<= 20/s`��İ���˷�����д�˽�ģ��Է�δװ֧��һ�� SHA-256 ��װ��֣������� `getPresets`/`sendBubble` �罻���ݡ�`requestFriend`/`acceptFriend`/`declineFriend` �Ӻ�����ת����� `pet.pose` ��ֱ���� `setPeerPose`/`playPeerMotion` ���������������� Guest è�䣨560ms ���Ź�����
   - **������ v2 Ȩ�ޣ�10 �**��
     - `activity.daily_stats`��ÿ�ռ���ͳ�� + ʵʱ��������/רעʱ�� `KuroSkill.activity.getLiveState()`��`keysLast10s / keysLast60s / cpm / activeSessionSecs / idleSecs`��������¶�������ݣ���
     - `pet.meta` / `pet.snapshot` / `pet.memory`����ȡ������Ϣ��2D & 3D ���ṩ��ʵ `avatarDataUrl` ͷ���� `pawDataUrl` èצ�ֱ���ͼ����ʵ��è����ֻ�������̱� `KuroSkill.pet.getMemory()`��
     - `pet.react`��v2������è���� `KuroSkill.pet.react(action, { durationMs? })`��`happy / cheer / wave / curious / doze / yawn / stretch / groom / knead / slow_blink / chin_scratch / tail_pat / purr / wake`����������ʾ�� `KuroSkill.pet.playSfx('chime'|'notice'|'alert'|'sneeze'|'meow'|'purr'|'land'|'click')`�������������ؾ�������
     - `pet.reminder`�������йܺ�̨���� `KuroSkill.reminder.set / list / remove / clear`��֧�� `interval` �����`daily` ÿ�ն�ʱ��`focus_streak` ����רע������`idle` ���������������ʱ�Σ�**�رմ����ճ�����**��ÿ������� 8 ������
     - `system.status`��v2��������ϵͳ״̬ `KuroSkill.system.getStatus()`���Ƿ����Ϸ/��λ��/�ֱ��������������ʼǱ�����/���״̬������ʱ�������ڣ���
     - `storage.local`��512 KB ����洢 `KuroSkill.storage.get / set / remove / listKeys`��
     - `image.export`������/���� PNG ͼƬ��
     - `file.local`��v2�����û�����ѡ���ļ��ĵ���/���� `KuroSkill.file.pickText / saveText`��ϵͳԭ���ļ��򣬽��� `txt/md/json/csv/tsv/yaml/yml/lrc`������ 2 MB������¶��������·������
   - **�����Ȩ�޵����� HUD ���� API**��
     - **èͷ������**��`KuroSkill.bubble.show({ title, sub?, icon?, actionLabel?, accent?, ttlMs? })` / `KuroSkill.bubble.dismiss()`��
     - **��è Skill Dock ʵʱ�Ҽ�**��`KuroSkill.dock.set({ value, unit?, badge?, tooltip?, accent?, progress?, countdownTo?, quickAction? })` / `KuroSkill.dock.clear()`��֧�ֵײ���������� `progress: 0..1` ��һ����ݲ�����ť `quickAction`������ `counter` �йܼ�������**�ص��󴰿�Ҳ��ֱ����è�Ե�һ�� +1 ����è��ף**�����ڿ���ʱͬ���ɷ� `KuroSkill.on('dock-action', ...)`����
4. **�ύǰ���ص������Լ�**��
   ```bash
   # ���������˫������ / ����������̨ / 4K-6K ���ε���
   npm run dev -- <skill-id>
   # ��ȫɨ������У��
   node scripts/build-skills.mjs --check
   npm run build
   ```
   ȷ���㱨������ PR / Issue �и��Ϲ��ܼ�顢��ͼ��Ȩ��˵�����ɣ����������̳���ʵս������ [docs/API-V3.md](docs/API-V3.md)����

## ?? ���������� (Contributors)

��л��������������Ϊ KuroCat ���ż�����̬���׿�Դ�����봴�⣡

- **[@mizyukuatu](https://github.com/mizyukuatu)** �� **?? ���չ��� (`KCS-SALARY`)**��[#1](https://github.com/qianyiai/KuroCat-Skills/issues/1) �� [#11](https://github.com/qianyiai/KuroCat-Skills/pull/11) �� [#30](https://github.com/qianyiai/KuroCat-Skills/pull/30) �� [mizyukuatu/kurocat-salary](https://github.com/mizyukuatu/kurocat-salary)��
- **[@yushuaige](https://github.com/yushuaige)����˧��** �� **?? èè��ˮ (`KCS-WATER-REMIND`)**��**?? èè�׿Ӵ��� (`KCS-POTTY-BUDDY`)**��[#2](https://github.com/qianyiai/KuroCat-Skills/pull/2) �� [#10](https://github.com/qianyiai/KuroCat-Skills/pull/10) �� [#13](https://github.com/qianyiai/KuroCat-Skills/pull/13) �� [#14](https://github.com/qianyiai/KuroCat-Skills/pull/14)��
- **[@Hxc0815](https://github.com/Hxc0815)�����⣩** �� **? �°൹��ʱ (`KCS-WORK-COUNTDOWN`)**��**?? ÿ�չ�����ǩ (`KCS-DAILY-NOTE`)**��**?? èè������ (`KCS-KURO-CALC`)**��[#3](https://github.com/qianyiai/KuroCat-Skills/pull/3) �� [#29](https://github.com/qianyiai/KuroCat-Skills/pull/29) �� [#31](https://github.com/qianyiai/KuroCat-Skills/pull/31) �� [#32](https://github.com/qianyiai/KuroCat-Skills/pull/32) �� [#56](https://github.com/qianyiai/KuroCat-Skills/pull/56)��
- **[����](https://cnb.cool/banxia.abc)����������** �� **?? �ü��ɾͻ���ǽ (`KCS-KEY-BADGES`)**��**?? è�䷬���� (`KCS-TOMATO-CLOCK`)**��**?? ���㵹��ʱ (`KCS-SLACK-COUNTDOWN`)**��**?? èè���м� (`KCS-TRAVEL-CAT`)**��**?? èè��ֵ��� (`KCS-CAT-VITALS`)**��**?? èè�ؼҡ��������� (`KCS-WORD-TOWER`)**��**?? ߣè��ǩ (`KCS-LUCKY-PAW`)**��[CNB PR #1](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/1) �� [CNB PR #38](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/38)��
- **YuS.** �� **?? ��ˮ�������� (`KCS-HYDRATE`)**��[CNB Issue #7](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/7)��
- **[@nix18](https://github.com/nix18)��NanamiAshimato / ����ѣ�** �� **?? �ǹ쵯��̨ 2.0 (`KCS-STARLIGHT-PINBALL`)**��**??? �������ε� (`KCS-SKYWEAVE-ISLES`)**��[#6](https://github.com/qianyiai/KuroCat-Skills/pull/6) �� [#9](https://github.com/qianyiai/KuroCat-Skills/pull/9) �� [#17](https://github.com/qianyiai/KuroCat-Skills/pull/17)��
- **[@creamJelly](https://github.com/creamJelly)** �� **?? è��ռ�� (`KCS-CAT-DIVINATION`)**��**? èè��ȭ (`KCS-CAT-RPS`)**��[#4](https://github.com/qianyiai/KuroCat-Skills/pull/4) �� [#5](https://github.com/qianyiai/KuroCat-Skills/pull/5)��
- **[@IIIDreamer](https://github.com/IIIDreamer)��Big Cat Meow��** �� **?? èè�鿨 (`KCS-CAT-GACHA`)**��[#7](https://github.com/qianyiai/KuroCat-Skills/pull/7) �� [#49](https://github.com/qianyiai/KuroCat-Skills/pull/49)��
- **[@6htymnkz78-del](https://github.com/6htymnkz78-del)��lex��** �� **?? Сè��ľ�� (`KCS-WOODEN-FISH`)**��[#8](https://github.com/qianyiai/KuroCat-Skills/pull/8) �� [#21](https://github.com/qianyiai/KuroCat-Skills/pull/21)��
- **[@THEHSY1](https://github.com/THEHSY1)��Thehsy��** �� **??? è������ (`KCS-CAT-RACING`)**��[#12](https://github.com/qianyiai/KuroCat-Skills/pull/12) �� [#20](https://github.com/qianyiai/KuroCat-Skills/pull/20)��
- **[@zhuaibai](https://github.com/zhuaibai)��С�ף�** �� **?? è��ʥ���� (`KCS-CAT-XMAS-TREE`)**��[#15](https://github.com/qianyiai/KuroCat-Skills/pull/15) �� [#25](https://github.com/qianyiai/KuroCat-Skills/pull/25)��
- **[@weisss](https://github.com/weisss)�����ӣ�** �� **?? èè������ (`KCS-PAY-TICKER`)**��[#16](https://github.com/qianyiai/KuroCat-Skills/pull/16)��
- **[@mawenshui](https://github.com/mawenshui)����Сˮ��** �� **? ʵʱ�����Ǳ��� (`KCS-LIVE-SPEED`)**��**?? ������� (`KCS-CAT-PROFILE`)**��[#18](https://github.com/qianyiai/KuroCat-Skills/pull/18) �� [#19](https://github.com/qianyiai/KuroCat-Skills/pull/19) �� [#23](https://github.com/qianyiai/KuroCat-Skills/pull/23)��
- **���** �� **?? è��ץѼ�� (`KCS-CATCH-DUCK`)**��**?? ץѼ��ץ��ֻ (`KCS-DUCK-ASK`)**��[CNB PR #8](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/8) �� [CNB PR #10](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/10)��
- **MM** �� **??? èè������ (`KCS-CAT-GYM`)**��[CNB PR #23](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/23)��
- **�Ѽ�** �� **?? ����ץ�� (`KCS-TYPING-MOUSE`)**��[CNB PR #24](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/24)��
- **ΰ���Vinkt** �� **?? �չ���ʽ (`KCS-CLOCK-OUT`)**��[CNB PR #29](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/29)��
- **����** �� **?? ָ������ (`KCS-FIDGET-SPINNER`)**��[CNB PR #33](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/33)��
- **CJP��Mi ManChi��** �� **?? è������ (`KCS-CAT-AQUARIUM`)**��[CNB PR #34](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/34)��
- **ɺ��** �� **?? èè�����嵥 (`KCS-CAT-MEMO`)**��[CNB PR #39](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/39)��
- **���Ȱ���** �� **?? ����bot �� ��н��Ͱ (`KCS-TOILET-SLACK`)**��[CNB PR #41](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/41)��
- **��루����˼�** �� **?? èèС���� (`KCS-CAT-COOK`)**��[CNB Issue #2](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/2)��
- **��������zhy��** �� **?? �����԰ (`KCS-MIMI-GARDEN`)**��[CNB Issue #4](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/4)��
- **IOoOI�����α���** �� **?? è������ (`KCS-CAT-FARM`)**��[CNB Issue #5](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/5) �� [#114](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/114) �� [#118](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/118)��
- **���** �� **?? ����ǩ (`KCS-LUCK-DRAW`)**��[CNB Issue #11](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/11)��
- **Loran** �� **?? èèͬƵԶ�� (`KCS-IDLE-CAT-QUEST`)**��[CNB Issue #15](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/15)��
- **���ң��ڰ�֮����** �� **?? è����� (`KCS-FISH-POND`)**��[CNB Issue #16](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/16)��
- **Ұ��** �� **?? è��̨���� (`KCS-CAT-BILLIARDS`)**��**? è�������� (`KCS-CAT-GOMOKU`)**��[CNB Issue #25](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/25) �� [CNB Issue #26](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/26)��
- **�˼�������** �� **?? è���ǩ (`KCS-CAT-NOTES`)**��[CNB Issue #28](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/28)��
- **bbbbbbo** �� **?? ���������� (`KCS-PIXEL-BREAKER`)**��[CNB Issue #30](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/30)��
- **���** �� **?? ���̼�¼ (`KCS-SMOKE-LOG`)**��[CNB Issue #36](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/36)��
- **�������ӣ�Vito��** �� **?? è����ӡ���� (`KCS-CAT-BIANZHONG`)**��[CNB Issue #40](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/40)��
- **���ˣ���������** �� **? ����è (`KCS-KITTY-MEMO`)**��[CNB Issue #45](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/45)��
- **���޽���** �� **?? è���ֶ� (`KCS-CAT-BAND`)**��[CNB Issue #46](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/46)��
- **ţ�����Զɣ�** �� **?? ���ʵ��˼�ʱ�� (`KCS-SALARY-TICKER`)**��[CNB KuroCat #2](https://cnb.cool/kurocat/KuroCat/-/issues/2)��
- **[@851682852](https://github.com/851682852)��ӱ�٣�** �� **??? ��С�ܼ����� (`KCS-BI-WEEK-CALC`)**��[#33](https://github.com/qianyiai/KuroCat-Skills/pull/33)��
- **С��󡣨HAMA��** �� **?? ����ľ�㡤����� (`KCS-CYBER-WOODEN-FISH`)**��[CNB KuroCat #4](https://cnb.cool/kurocat/KuroCat/-/issues/4)��
- **[@lvboy1](https://github.com/lvboy1)��lvboy��** & **����CNB @һ�֣������棩��** �� **?? ˫è�㻭�Ҳ� (`KCS-DUAL-SKETCH`)**��[#36](https://github.com/qianyiai/KuroCat-Skills/issues/36) �� [CNB Issue #67](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/67)��
- **��һ��** �� **?? ˫è�ڰ� (`KCS-DUAL-BILLIARDS`)**��[CNB PR #73](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/73)��
- **[@jinhuizi0308-tech](https://github.com/jinhuizi0308-tech)������С��ʺ�٣�** �� **?? èè 2048 (`KCS-CAT-2048`)**��[#43](https://github.com/qianyiai/KuroCat-Skills/issues/43)��
- **¹̨��Tohru��** �� **?? ˫è���� (`KCS-DUAL-XIANGQI`)**��[CNB Issue #75](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/75)��
- **��С��** �� **? ˫è�������� (`KCS-DUAL-CHESS`)**��[CNB PR #84](https://cnb.cool/kurocat/KuroCat-Skills/-/pulls/84) �� [CNB Issue #83](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/83)��
- **����֥ʿ��ZekeLin��** �� **?? ���﷨�� (`KCS-MEOW-FRENCH`)**��[CNB Issue #99](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/99)��
- **����** �� **?? ˫è������ (`KCS-DUAL-JUNGLE`)**��[CNB Issue #93](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/93) �� [CNB Issue #108](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/108) �� [CNB Issue #120](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/120)��
- **����** �� **?? �����Ƶ������� (`KCS-CREAM-FLIGHT`)**��[CNB Issue #109](https://cnb.cool/kurocat/KuroCat-Skills/-/issues/109)��
- **[@YuanXia119](https://github.com/YuanXia119)��YuanXia��** �� **? ˫è������ (`KCS-DUAL-GOMOKU`)**��[#35](https://github.com/qianyiai/KuroCat-Skills/pull/35)��

