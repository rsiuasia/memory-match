# One-off helper that wrote the built-in packs in packs/. The JSON files are the
# source of truth now: edit them directly. Kept for reference.
import json, os
ROOT = os.path.join(os.path.dirname(__file__), '..')
def save(name, data):
    with open(os.path.join(ROOT, 'packs', name + '.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2); f.write('\n')

def L(en, zh, ja): return {"en": en, "zh": zh, "ja": ja}

# 🐶 Pictures
pics = [("dog","🐶","Dog","狗","いぬ",1),("cat","🐱","Cat","貓","ねこ",1),("rabbit","🐰","Rabbit","兔子","うさぎ",1),
 ("bear","🐻","Bear","熊","くま",1),("pig","🐷","Pig","豬","ぶた",1),("chick","🐥","Chick","小雞","ひよこ",1),
 ("panda","🐼","Panda","熊貓","パンダ",2),("cow","🐮","Cow","牛","うし",2),("frog","🐸","Frog","青蛙","かえる",2),
 ("lion","🦁","Lion","獅子","ライオン",2),("monkey","🐵","Monkey","猴子","さる",2),("fish","🐟","Fish","魚","さかな",2),
 ("elephant","🐘","Elephant","大象","ぞう",3),("apple","🍎","Apple","蘋果","りんご",3),("banana","🍌","Banana","香蕉","バナナ",3),
 ("strawberry","🍓","Strawberry","草莓","いちご",3),("car","🚗","Car","汽車","くるま",3),("ball","⚽","Ball","球","ボール",3),
 ("star","⭐","Star","星星","ほし",3),("flower","🌸","Flower","花","はな",3)]
save('pictures', {"id":"pictures","title":L("Pictures","圖片","えあわせ"),"icon":"🐶","color":"#FFB38A","motif":"clouds",
 "langs":["en","zh","ja"],"items":[{"id":i,"a":{"type":"emoji","value":e},"b":{"type":"emoji","value":e},
 "say":L(en+"!",zh+"！",ja+"！"),"level":lv} for i,e,en,zh,ja,lv in pics]})

# 🔢 Numbers
en=["One","Two","Three","Four","Five","Six","Seven","Eight","Nine","Ten"]
zh=["一","二","三","四","五","六","七","八","九","十"]
ja=["いち","に","さん","よん","ご","ろく","なな","はち","きゅう","じゅう"]
items=[]
for n in range(1,11):
    k=n-1
    items.append({"id":f"n{n}","a":{"type":"numeral","value":str(n)},"b":{"type":"dots","value":n},
      "say":L(en[k]+"!",zh[k]+"！",ja[k]+"！"),
      "cheer":L(f"{en[k]}! {en[k]} dot{'s' if n>1 else ''}!",f"{zh[k]}！{zh[k]}個點點！",f"{ja[k]}！てんてん {ja[k]}こ！"),
      "level":1 if n<=5 else 2})
for n in range(1,11):
    k=n-1
    items.append({"id":f"n{n}-han","group":f"n{n}","langs":["zh"],"a":{"type":"numeral","value":str(n),"show":{"zh":zh[k]}},
      "b":{"type":"dots","value":n},"say":L(en[k]+"!",zh[k]+"！",ja[k]+"！"),"level":3})
save('numbers', {"id":"numbers","title":L("Numbers","數字","かず"),"icon":"🔢","color":"#FFC94A","motif":"stars",
 "langs":["en","zh","ja"],"items":items})

# 🔤 Letters (English only)
letters=[("A","🍎","apple",1),("B","🏀","ball",1),("C","🐱","cat",1),("D","🐶","dog",1),("E","🥚","egg",1),("F","🐟","fish",1),
 ("G","🍇","grapes",2),("H","🎩","hat",2),("I","🍦","ice cream",2),("J","🧃","juice",2),("K","🪁","kite",2),("L","🦁","lion",2),
 ("M","🌙","moon",2),("N","👃","nose",3),("O","🐙","octopus",3),("P","🐷","pig",3),("Q","👸","queen",3),("R","🌈","rainbow",3),
 ("S","☀️","sun",3),("T","🌳","tree",3),("U","☂️","umbrella",3),("V","🎻","violin",3),("W","🍉","watermelon",3),
 ("Y","🪀","yo-yo",3),("Z","🦓","zebra",3)]
save('letters', {"id":"letters","title":L("Letters","字母","アルファベット"),"icon":"🔤","color":"#B79CF2","motif":"stars",
 "langs":["en"],"items":[{"id":c.lower(),"a":{"type":"letter","value":c,"say":{"en":c}},"b":{"type":"emoji","value":e,"say":{"en":w}},
 "say":{"en":f"{c}… {w}!"},"level":lv} for c,e,w,lv in letters]})

def picture_pack(pid, title, icon, color, motif, scene, rows, word_level3=False):
    items=[]
    for idx,(key,en_,zh_,ja_,lv) in enumerate(rows):
        src=f"art/{pid}/{key}.svg"
        items.append({"id":key,"a":{"type":"image","src":src},"b":{"type":"image","src":src},
          "say":L(en_+"!",zh_+"！",ja_+"！"),"level":lv})
    if word_level3:
        for key,en_,zh_,ja_,lv in rows:
            items.append({"id":key+"-word","group":key,"a":{"type":"image","src":f"art/{pid}/{key}.svg"},
              "b":{"type":"word","text":L(en_,zh_,ja_)},"say":L(en_+"!",zh_+"！",ja_+"！"),"level":3})
    save(pid, {"id":pid,"title":title,"icon":icon,"color":color,"motif":motif,"scene":f"art/scenes/{scene}.svg",
      "langs":["en","zh","ja"],"items":items})

picture_pack('dimsum', L("Dim Sum","點心","てんしん"), "🥟", "#FF9A3C", "clouds", "dimsum", [
 ("hargow","Shrimp dumpling","蝦餃","ハーガオ",1),("siumai","Siu mai","燒賣","シューマイ",1),("charsiubao","BBQ pork bun","叉燒包","チャーシューまん",1),
 ("xiaolongbao","Soup dumpling","小籠包","ショーロンポー",1),("eggtart","Egg tart","蛋塔","エッグタルト",1),("sesameball","Sesame ball","芝麻球","ごまだんご",1),
 ("cheungfun","Rice noodle roll","腸粉","ちょうふん",2),("turnipcake","Turnip cake","蘿蔔糕","だいこんもち",2),("springroll","Spring roll","春捲","はるまき",2),
 ("lomaigai","Sticky rice","糯米雞","ちまき",2),("custardbun","Custard bun","流沙包","カスタードまん",2),("malaigo","Sponge cake","馬拉糕","マーラーカオ",2)], word_level3=True)

picture_pack('world', L("Around the World","環遊世界","せかいりょこう"), "🌍", "#7FD9C4", "clouds", "world", [
 ("taipei101","Taipei 101","台北101","タイペイ いちまるいち",1),("fuji","Mount Fuji","富士山","ふじさん",1),("greatwall","Great Wall","長城","ばんりのちょうじょう",1),
 ("pyramids","Pyramids","金字塔","ピラミッド",1),("eiffel","Eiffel Tower","艾菲爾鐵塔","エッフェルとう",1),("liberty","Statue of Liberty","自由女神","じゆうのめがみ",2),
 ("bigben","Big Ben","大笨鐘","ビッグベン",2),("operahouse","Sydney Opera House","雪梨歌劇院","シドニーのオペラハウス",2),("pisa","Leaning Tower of Pisa","比薩斜塔","ピサのしゃとう",2),
 ("goldengate","Golden Gate Bridge","金門大橋","ゴールデンゲートブリッジ",2)])

picture_pack('rescue', L("Rescue Team","救援小隊","レスキューたい"), "🚒", "#FF7A6B", "stars", "rescue", [
 ("firetruck","Fire truck","消防車","しょうぼうしゃ",1),("policecar","Police car","警車","パトカー",1),("ambulance","Ambulance","救護車","きゅうきゅうしゃ",1),
 ("helicopter","Rescue helicopter","救援直升機","レスキューヘリ",1),("digger","Digger","挖土機","ショベルカー",1),("cone","Traffic cone","三角錐","コーン",1),
 ("lifeboat","Lifeboat","救生艇","きゅうめいボート",2),("recyclingtruck","Recycling truck","資源回收車","リサイクルしゃ",2),("towtruck","Tow truck","拖吊車","レッカーしゃ",2),
 ("streetsweeper","Street sweeper","掃街車","ろめんせいそうしゃ",2),("firehose","Fire hose","消防水帶","しょうぼうホース",2)])

picture_pack('forest', L("Forest Friends","森林好朋友","もりのなかま"), "🌳", "#7DBE6A", "leaves", "forest", [
 ("hedgehog","Hedgehog","刺蝟","はりねずみ",1),("owl","Owl","貓頭鷹","ふくろう",1),("fox","Fox","狐狸","きつね",1),("rabbit","Rabbit","兔子","うさぎ",1),
 ("frog","Frog","青蛙","かえる",1),("mushroom","Mushroom","香菇","きのこ",1),("squirrel","Squirrel","松鼠","りす",2),("deer","Deer","鹿","しか",2),
 ("ladybug","Ladybug","瓢蟲","てんとうむし",2),("butterfly","Butterfly","蝴蝶","ちょうちょ",2),("acorn","Acorn","橡實","どんぐり",2),("pinecone","Pinecone","松果","まつぼっくり",2)])

picture_pack('fairytales', L("Fairy Tales","童話故事","むかしばなし"), "👑", "#E86AA6", "stars", "fairytales", [
 ("threepigs","Three little pigs","三隻小豬","さんびきのこぶた",1),("wolf","Big bad wolf","大野狼","おおかみ",1),("redhood","Little Red Riding Hood","小紅帽","あかずきん",1),
 ("gingerbread","Gingerbread man","薑餅人","ジンジャーブレッドマン",1),("frogprince","Frog prince","青蛙王子","かえるのおうじさま",1),
 ("goldilocks","Goldilocks","金髮女孩","きんぱつのおんなのこ",2),("threebears","Three bears","三隻熊","さんびきのくま",2),("glassslipper","Glass slipper","玻璃鞋","ガラスのくつ",2),
 ("pumpkincoach","Pumpkin coach","南瓜馬車","かぼちゃのばしゃ",2),("magiclamp","Magic lamp","神燈","まほうのランプ",2)])

with open(os.path.join(ROOT,'packs','index.json'),'w',encoding='utf-8') as f:
    json.dump({"packs":["pictures.json","numbers.json","letters.json","dimsum.json","world.json","rescue.json","forest.json","fairytales.json"]}, f, ensure_ascii=False, indent=2); f.write('\n')
print('ok')
