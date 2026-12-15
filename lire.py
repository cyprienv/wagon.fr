import io,zipfile,urllib.request as u
U='https://ftp.autorite-transports.fr/circulations_ferroviaires.zip'
r=u.urlopen(u.Request(U,method='HEAD'));print(dict(r.headers));N=int(r.headers['Content-Length'])
class F(io.RawIOBase):
    p=0
    def seekable(s):return True
    def readable(s):return True
    def tell(s):return s.p
    def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else N+o;return s.p
    def readinto(s,b):
        if s.p>=N:return 0
        e=min(N,s.p+len(b))-1;d=u.urlopen(u.Request(U,headers={'Range':f'bytes={s.p}-{e}'})).read(len(b));b[:len(d)]=d;s.p+=len(d);return len(d)
z=zipfile.ZipFile(io.BufferedReader(F(),1<<20))
for i in z.infolist():print(i.filename,i.file_size,i.compress_size)
for i in z.infolist():
    if i.is_dir():continue
    with z.open(i) as f:print('=====',i.filename);print(f.read(1500))
