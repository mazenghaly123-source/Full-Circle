import json,struct,sys,io
import numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); B=b[20+n+8:]
    def acc(i):
        a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; c=NC[a['type']]; o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride',0); sz=np.dtype(t).itemsize*c
        if st and st!=sz: r=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=st*(a['count']-1)+sz),(a['count'],sz),(st,1)).copy().view(t).reshape(-1,c)
        else: r=np.frombuffer(B,t,a['count']*c,o).reshape(-1,c)
        return r
    def img(i):
        t=j['textures'][i]; im=j['images'][t['source']]; bv=j['bufferViews'][im['bufferView']]; o=bv.get('byteOffset',0); return Image.open(io.BytesIO(B[o:o+bv['byteLength']]))
    return j,acc,img
if __name__=='__main__':
    for f in sys.argv[1:]:
        j,acc,img=load(f'glb/{f}.glb'); print('=====',f,'nodes',len(j['nodes']),'meshes',len(j['meshes']),'mats',len(j.get('materials',[])),'imgs',len(j.get('images',[])))
        R=[]
        for mi,m in enumerate(j['meshes']):
            for p in m['primitives']:
                a=p['attributes']; idx=acc(p['indices']) if 'indices' in p else None; t=(len(idx) if idx is not None else j['accessors'][a['POSITION']]['count'])//3; uv=acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else None; P=acc(a['POSITION'])
                M=j['materials'][p['material']] if 'material' in p else {}; pb=M.get('pbrMetallicRoughness',{}); tx=pb.get('baseColorTexture'); s=img(tx['index']).size if tx else None; nt=M.get('normalTexture'); ns=img(nt['index']).size if nt else None
                R.append((t,m.get('name','')[:26],M.get('name','')[:34],[round(x,2) for x in pb.get('baseColorFactor',[1,1,1,1])],s,ns,None if uv is None else (np.round(uv.min(0),2).tolist(),np.round(uv.max(0),2).tolist()),np.round(P.min(0),2).tolist(),np.round(P.max(0),2).tolist(),'COLOR_0' in a))
        for r in sorted(R,key=lambda q:-q[0])[:26]: print(*r)
        if len(R)>26: print('... +',len(R)-26)
