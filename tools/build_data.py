import json,os
d=json.load(open(os.path.join(os.path.dirname(__file__),'..','data','gamedata.json')))
open(os.path.join(os.path.dirname(__file__),'..','data.js'),'w').write('window.GAME_DATA='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n')
print('data.js ok')
