# görünen maçın hata ölçümü: python3 tools/mac_goz.py <klasör> <ek…>
import json,sys,math,collections,os
S=sys.argv[1];H=math.hypot
for ek in sys.argv[2:]:
    D=json.load(open(S+'/gt_td'+ek+'.json'));O=json.load(open(S+'/ot'+ek+'.json'));n=len(D)
    c=collections.Counter();ev=collections.defaultdict(list);top=collections.Counter()
    cl=[r[0] for r in O['f']]
    print('==',ek,'kare',n,'ot',len(O['f']),'mod',dict(collections.Counter(d['m'] for d in D)),'maç sn',round(D[-1]['t']-D[0]['t']))
    ovl={}
    for k in range(1,n):
        a,b=D[k-1],D[k];dv=b['vt']-a['vt'];r=max(1,dv*60) if dv<.5 else 1
        cutb=dv>.4 or dv<0
        if cutb:c['kesme']+=1;continue
        dt=1/60*r
        for i in range(22):
            p,q=a['f'][i],b['f'][i]
            if not p or not q:continue
            v=H(q[0]-p[0],q[1]-p[1])/dt
            if v>11:c['hizli']+=1;ev['hizli'].append((k,i,round(v),q[3],b['m'],round(q[6],1)))
            y=abs((q[8]-p[8]+math.pi)%(2*math.pi)-math.pi)/dt
            if y>14:c['donus']+=1;ev['donus'].append((k,i,round(y),q[3],b['m'],round(q[6],1)))
            if v>12 and not q[3]:top[i]+=1
        for i in range(22):
            for j in range(i+1,22):
                p,q=b['f'][i],b['f'][j]
                if p and q:
                    s=H(p[0]-q[0],p[1]-q[1])
                    if s<.42:
                        c['icice']+=1;ovl[(i,j)]=ovl.get((i,j),0)+1
                        if ovl[(i,j)]==6:ev['icice'].append((k,i,j,round(s,2),p[3],q[3],b['m']))
                    else:ovl.pop((i,j),None)
        g,h=a['gb'],b['gb'];w=math.dist(g,h)/dt
        if w>42:c['top hizli']+=1;ev['top hizli'].append((k,round(w),b['m'],b['h']))
        s=H(h[0]-b['b'][0],h[2]-b['b'][1])
        if s>1.2:c['top sapma']+=1;ev['top sapma'].append((k,round(s,1),b['m']))
        if b['m']=='live':
            c['canli']+=1
            # yön değişimi: kimse yakın değilken
            if k>1:
                z=D[k-2]['gb'];v1=(g[0]-z[0],g[2]-z[2]);v2=(h[0]-g[0],h[2]-g[2]);s1,s2=H(*v1)/dt,H(*v2)/dt
                if s1>4 and s2>4:
                    ang=abs((math.atan2(v2[1],v2[0])-math.atan2(v1[1],v1[0])+math.pi)%(2*math.pi)-math.pi)
                    nd=min((H(q[0]-h[0],q[1]-h[2]) for q in b['f'] if q),default=9)
                    if ang>.25 and nd>1.1:c['sebepsiz yon']+=1;ev['sebepsiz yon'].append((k,round(ang,2),round(nd,1),round(h[1],1)))
                if abs(s2-s1)>8 and min((H(q[0]-h[0],q[1]-h[2]) for q in b['f'] if q),default=9)>1.3:c['sebepsiz hiz']+=1;ev['sebepsiz hiz'].append((k,round(s1),round(s2),round(h[1],1)))
    F=O['f'];vis=collections.Counter(r[6] for r in F);print(' top görünür: dışarıda',vis[0],'kenarda',vis[1],'içeride',vis[2])
    run=[];st=None
    for j,r in enumerate(F):
        if r[6]==0:
            if st is None:st=j
        elif st is not None:
            if j-st>8:run.append((st,j-st,[round(x,1) for x in F[st][1:4]],F[st][4]))
            st=None
    print(' top kadraj dışı:',run[:8])
    K=collections.defaultdict(list)
    for e in O['kd8']:
        if e[0]=='F' and abs(e[1]-e[2])<.012:K['vurus ayak'].append(e[4])
        if e[0]=='C' and abs(e[1]-e[2])<.012:K['duran ayak'].append(e[4])
        if e[0]=='T' and abs(e[1]-e[2])<.012:K['mudahale ayak'].append(e[4])
    for a_,v in K.items():
        v.sort();print(' ',a_,'n',len(v),'ort',round(sum(v)/len(v),3),'p90',v[int(len(v)*.9)],'enk',v[-1])
    for key in sorted(k for k in O['fs'] if len(k)==2 and k[0] in 'gktac' and k[1] in '01234'):
        x=O['fs'][key];print('  kayma',key,'n',x[0],'ort %.2f m/s'%(x[1]/max(1,x[0])),'>.3 %d%%'%(100*x[2]/max(1,x[0])),'>1 %d%%'%(100*x[3]/max(1,x[0])),'>2.5 %d%%'%(100*x[4]/max(1,x[0])),end=';')
    print()
    print('  aksiyonda:',' '.join('%s n%d %.2f/%d%%'%(k,x[0],x[1]/x[0],100*x[3]/x[0]) for k,x in sorted(O['fs'].items(),key=lambda q:-q[1][1]) if k[0]=='A' and x[0]>15))
    print(' ',dict(c))
    for a_,v in ev.items():print('  ',a_,v[:9] if a_!='icice' else v[:14])
