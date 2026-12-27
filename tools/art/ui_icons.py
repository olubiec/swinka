"""Icons of the interface, one hand for all of them. Imported by bistro_art.py.

Every icon is a 14x14 grid; the dark outline is added around it, so the sprite is 16x16.
Rules: light from the top left, three tones per material, the palette of the dishes, the shape fills the grid.
Preview: python3 tools/art/ui_icons.py preview.png
"""
import sys
import bistro_art as B

KEY = {'a': B.W0, 'b': B.W1, 'c': B.W2, 'd': B.W3, 'e': B.W4, 'f': B.CR0, 'g': B.CR1, 'h': B.CR2, 'i': B.CR3, 'j': B.H0, 'l': B.H1, 'm': B.H2, 'n': B.H3,
       'o': B.G0, 'p': B.G1, 'q': B.G2, 'r': B.G3, 's': B.G4, 't': B.B1, 'u': B.B2, 'v': B.B3, 'w': B.B4, 'A': B.R0, 'B': B.R1, 'C': B.R2, 'D': B.R3,
       'E': B.O1, 'F': B.O2, 'G': B.O3, 'H': B.P0, 'I': B.P1, 'J': B.P2, 'k': B.INK}

ICONS = {
    'place_garden': '''
......ss......
..ss.srrq.ss..
.srrq.rq.srrq.
srrqqqrqsrrqqq
.qqp.srrq.qqp.
..q.srrqqq.q..
..q..qrqp..q..
..q...q....q..
eeeeeeeeeeeeee
dddddddddddddd
bbbbbbbbbbbbbb
.dcccckkccccb.
.dcccccccccbb.
.bbbbbbbbbbbb.''',
    'place_kitchen': '''
....i....i....
...i....i.....
....i....i....
......ll......
.....jllj.....
..CCCCCCCCCB..
.DCCCCCCCCBBA.
kkkkkkkkkkkkkk
DDCCCCCCBBBBAA
k.DCCCCBBBBA.k
..DCCCCBBBBA..
..DCCCBBBBBA..
..CCCBBBBBAA..
...AAAAAAAA...''',
    'place_bistro': '''
......CC......
....DCCCCB....
..DCCCCCCBBB..
DCCCCCCCBBBBBA
AAAAAAAAAAAAAA
.iBBiiBBiiBBh.
.iBBiiBBiiBBh.
.hAAhhAAhhAAg.
.ivviiiiidddg.
.iuviiiidcccg.
.ivviiiidcclg.
.iiiiiiidcccg.
.hhhhhhhdcccg.
.ffffffffffff.''',
    'place_house': '''
......CC..dd..
.....DCCB.dc..
....DCCCCBdc..
...DCCCCCBBb..
..DCCCCCCCBBA.
.DCCCCCCCCBBBA
AAAAAAAAAAAAAA
.iiiiiiiiiihg.
.ivvwiidddihg.
.iuvviidccihg.
.iuuviidcchhg.
.iiiiiidclhhg.
.hhhhhhdcchgg.
.ffffffffffff.''',
    'bed': '''
ec............
dc............
dc............
dciii.........
dchiihDDDDD.ec
dcghhgCCCCCCdc
dcBCCCCCCCCBdc
dcBBCCCCCCBBdc
dcBBBBBBBBBAdc
dcAAAAAAAAAAdc
deeeeeeeeeeedc
dccccccccccccb
db..........cb
bb..........bb''',
    'shop': '''
.....bb.bb....
....b.....b...
....b.....b...
.hhhhhhhhhhhg.
.ihhhhhhhhhgg.
.ihhhhrhrhhgg.
.ihhhrrrrrhgg.
.ihhhhrqrhhgg.
.ihhhrrrqrhgg.
.ihhhhqhqhhgg.
.ihhhhhqhhhgg.
.ihhhhhhhhhgg.
.hhggggggggff.
.ffffffffffff.''',
    'palette': '''
....eeeee.....
..eedddddde...
.eddCCdduudd..
.edCCBdduuddd.
edddCdddddrrdc
edddddddddrqdc
edmmdddddddddc
edmlddddddddc.
eddddddd..ddc.
.eddGFd...dc..
.edddFdd.ddc..
..ddddddddc...
...cddddcc....
.....ccc......''',
    'phone': '''
..uuuuuuuuuu..
.uvvvvvvvvvvu.
.uvvkkkkkkvvu.
.uiiiiiiiiihu.
.uiissiissihu.
.uisrrsrrqihu.
.uisrrrrqqihu.
.uiirrrqqhihu.
.uisrrqrrqihu.
.uiiqqpqqihhu.
.uiiiiippihhu.
.uhhhhhhhhhhu.
.uvvvviivvvuu.
..tttttttttt..''',
    'help': '''
...vvvvvvv....
..vvvvvvvvvu..
.vvviiiiivvuu.
.vviiuuiiivuu.
.vviiuuviivuu.
.vvuuuvviivuu.
.vvvvvviiuvuu.
.vvvvviiuuvuu.
.vvvvviiuvvuu.
.vvvvvuuuvvuu.
.vvvvviivvvuu.
.vvvvviiuvuuu.
..uuuuuuuuuu..
...tttttttt...''',
    'diary': '''
..............
.iii......iii.
iiiiii..iiiiih
iiiiiiffiiiiih
iccciiffiCCiih
iiiiiifgCCCCih
iccccifgCCCBih
iiiiiifgiCBiih
iccciifgiiiiih
iiiiiifgiccccg
iccccifgiiiiig
ihhhhifgihhhgg
BBBBBBffBBBBBA
.AAAAAAAAAAAA.''',
    'brush': '''
...........Dw.
..........DCw.
.........DCC..
........DCCB..
.......DCCB...
.......wCB....
......ivw.....
.....ivvu.....
....edvu......
...eddcu......
..eddccb......
..edcccb......
.edccbb.......
.dbbb.........''',
    'album_book': '''
.uvvvvvvvvvv..
tuvvvvvvvvvvu.
tuvvvvDvvvvvu.
tuvvvDCCvvvvu.
tuvvDCCCBvvvu.
tuvDCCCCBBvvu.
tuvvCCCBBvvvu.
tuvvvCBBvvvvu.
tuvvvvBvvvvvu.
tuuuuuuuuuuuu.
tuuuuuuuuuuut.
tiiiiiiiiiihg.
thhhhhhhhhhgg.
.tttttttttttt.''',
    'clover': '''
..ssr...srr...
.srrrr.srrrq..
srrrrrsrrrrqq.
srrrrrrrrrrqq.
.rrrrrrqrrqq..
..rrrrqqqqq...
.srrrqqqrrrq..
srrrrrqrrrrqq.
srrrrqqrrrrqq.
.rrrqqpqrrqq..
..qqq.pp.qq...
.......pp.....
........ppp...
.........pp...''',
    'check': '''
..............
............s.
...........srq
..........srrq
.........srrq.
.s......srrq..
srr....srrq...
srrr..srrq....
.qrrrsrrq.....
..qrrrrq......
...qrrq.......
....qq........
..............
..............''',
    'x_close': '''
..............
.DC.......DC..
DCCC.....DCCB.
CCCCC...DCCCB.
.BCCCC.DCCCB..
..BCCCCCCCB...
...BCCCCCB....
...DCCCCCB....
..DCCCBCCCB...
.DCCCB.BCCCB..
DCCCB...BCCCB.
BCCB.....BCCB.
.BB.......BB..
..............''',
    'x_plus': '''
.....ssss.....
.....srrq.....
.....srrq.....
.....srrq.....
.....srrq.....
ssssssrrqsssss
srrrrrrrrrrrrq
srrrrrrrrrrrrq
qqqqqrrrqqqqqq
.....srrq.....
.....srrq.....
.....srrq.....
.....srrq.....
.....qqqq.....''',
    'back_arrow': '''
..............
.....ee.......
....edd.......
...eddd.......
..edddeeeeeee.
.eddddddddddd.
eddddddddddddc
dddddddddddddc
.cdddddddddcc.
..cdddcccccc..
...cddc.......
....cdc.......
.....cc.......
..............''',
    'upgrade_arrow': '''
......ss......
.....srrq.....
....srrrrq....
...srrrrrrq...
..srrrrrrrrq..
.srrrrrrrrrrq.
srrrrrrrrrrrqq
qqqqrrrrrqqqqq
....srrrrq....
....srrrrq....
....srrrrq....
....srrrrq....
....srrrqq....
....qqqqqq....''',
    'flame': '''
......F.......
......FF......
.....FFF......
..F..FFFF..F..
..FFFFFFFF.FF.
.FFFGGFFFFFFF.
.FFGGGGFFFFFE.
FFFGGGGGFGFFE.
FFGGnnGGGGFFE.
FFGnnnnGnGFEE.
FFGnnnnnnGFEE.
.FGGnnnnGGFE..
..FFGGGGFEE...
....EEEEE.....''',
    'gear': '''
.....hhhg.....
.hh..hiig..gg.
hiighiiihghiig
.iiiiiiiiiihg.
..iihggghhhg..
hiihg....ghhgg
iiig......ghhg
hiig......ghgg
gghhg....ghggf
..hihgggghhg..
.hhhhhhhhhhgg.
ghhggghhgfggff
.gg..ghgf..ff.
.....gfff.....''',
    'gift': '''
...mmm..mmm...
..m..mmmm..l..
..mm..ll..ll..
...mmmllmll...
DCCCCnmllCCCCB
CCCCCnmllCCCBB
AAAAAjjjjAAAAA
.DCCCnmllCCCB.
.DCCCnmllCCCB.
.DCCCnmllCCCB.
.DCCCnmllCCBB.
.DCCCnmllCCBB.
.CCCBnmllBBBB.
.AAAAjjjjAAAA.''',
    'heart': '''
..............
.DDC....CCC...
DDDCC..CCCCB..
DiDCCCCCCCCBB.
DDCCCCCCCCCBB.
CCCCCCCCCCCBB.
CCCCCCCCCCBBA.
.CCCCCCCCBBA..
..CCCCCCBBA...
...CCCCBBA....
....CCBBA.....
.....CBA......
......A.......
..............''',
    'heart_empty': '''
..............
.fff....fff...
ffhff..ffhff..
fhhhffffhhhff.
fhhhhffhhhhff.
fhhhhhhhhhhff.
ffhhhhhhhhhff.
.ffhhhhhhhff..
..ffhhhhhff...
...ffhhhff....
....ffhff.....
.....fff......
......f.......
..............''',
    'lamp': '''
....nnmmm.....
...nnmmmml....
...nmmmmml....
..nnmmmmmll...
..nmmmmmmml...
.nnmmmmmmmll..
.nmmmmmmmmll..
.jjjjjjjjjjj..
.....dcc......
.....dcc......
.....dcc......
.....dcc......
...edddccc....
..dcccccccb...''',
    'music_note': '''
.....uuuuuuuu.
....uvvvvvvvu.
....uvvvvvvuu.
....uuuuuuuuu.
....uu.....uu.
....uu.....uu.
....uu.....uu.
....uu.....uu.
....uu.....uu.
.vvvuu..vvvuu.
vvvvuu.vvvvuu.
vvvuut.vvvuut.
uuuutt.uuuutt.
.ttt....ttt...''',
    'x_music_off': '''
D....ffffffff.
CD..fggggggff.
.CD.fgggggfff.
..CDffffffff..
...CDf.....ff.
....CD.....ff.
....fCD....ff.
....ffCD...ff.
....ff.CD..ff.
.gggff..CDgff.
ggggff.ggCDff.
gggfff.gggCDf.
fffff..ffffCD.
.fff....fff.C.''',
    'padlock': '''
....wwwvv.....
...wvvvvvu....
..wvv...vuu...
..wv.....vu...
..wv.....vu...
..wv.....vu...
nnmmmmmmmmmmm.
nmmmmmmmmmmll.
nmmmmkkkmmmll.
nmmmmkkkmmmll.
nmmmmmkmmmlll.
nmmmmmkmmmllj.
mmmmmmmmlllljj
.jjjjjjjjjjjj.''',
    'order_scroll': '''
.eeeeeeeeeee..
edddddddddddc.
.cccccccccccb.
..iiiiiiiiih..
..iccccciiih..
..iiiiiiiiih..
..icccccccih..
..iiiiiiiiih..
..iccccciCCh..
..iiiiiiCCCB..
..hhhhhhCCBB..
.eeeeeeeeBBe..
edddddddddddc.
.cccccccccccb.''',
    'pause': '''
..............
.eedd...eedd..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.eddc...eddc..
.cccc...cccc..
..............''',
    'play': '''
..ss..........
..srrs........
..srrrrs......
..srrrrrrs....
..srrrrrrrrs..
..srrrrrrrrrs.
..srrrrrrrrrrq
..srrrrrrrrrqq
..srrrrrrrqqq.
..srrrrrqqq...
..srrrqqq.....
..srqqq.......
..qqq.........
..............''',
    'x_next': '''
..............
ed.........ed.
eddd.......dc.
eddddd.....dc.
eddddddd...dc.
eddddddddd.dc.
eddddddddd.dc.
eddddddddc.dc.
edddddddcc.dc.
eddddddc...dc.
eddddc.....dc.
eddc.......dc.
ec.........cc.
..............''',
    'x_repeat': '''
.........r....
.........rr...
...ssrrrrrrr..
..srrrrrrrrrq.
.srrqqqqqrrq..
.srq.....rq...
.srq.....q..q.
.sq..s.....rq.
....sr.....rq.
...srr....rrq.
..srrrrrrrrq..
...qrrrrrrq...
....qr........
.....q........''',
    'x_shuffle': '''
.........s....
.........rs...
rrr......rrs..
rrrr...rrrrrr.
qqrrr.rrrrrrrq
...rrrrq.rrq..
....rrq..rq...
...rrrr..q....
..rrrqrr.s....
rrrrq.qrrrs...
rrrq...qrrrrr.
qqq.....rrrrrq
.........rrq..
.........rq...''',
    'replay': '''
.....vvvvv....
...vvvvvvvvu..
..vvvuuuuvvuu.
.vvvu....uuvu.
.vvu......u...
vvu...........
vvu......v....
vvu......vv...
.vvu.....vvu..
.vvvu..vvvvvu.
..vvvvvvvvvvuu
...uvvvvuvvuu.
.....uuu.vuu..
.........uu...''',
    'sound_on': '''
.....d........
....ed........
...edd....v...
..eddd.....v..
eeeddd..v..vu.
eddddd..vu..v.
eddddd..vu..v.
eddddc..vu..v.
ddddcc..vu..v.
cccdcc..v..vu.
..ccdc.....v..
...ccc....v...
....cc........
.....c........''',
    'sound_off': '''
.....d........
....ed........
...edd........
..eddd........
eeeddd.CC...CC
eddddd.CCC.CCC
eddddd..CCCCC.
eddddc...CCC..
ddddcc..CCCCC.
cccdcc.CCC.CCC
..ccdc.CC...CC
...ccc........
....cc........
.....c........''',
    'star': '''
......nn......
......nn......
.....nmmm.....
.....nmmm.....
nnnnnnmmmmmmmm
.nnmmmmmmmmml.
..nmmmmmmmml..
...mmmmmmll...
...mmmmmmll...
..mmmmmmmlll..
..mmmmllmlll..
..mml....lll..
.ml........lj.
..............''',
    'x_star_empty': '''
......ff......
......ff......
.....fhhf.....
.....fhhf.....
ffffffhhffffff
.fhhhhhhhhhhf.
..fhhhhhhhhf..
...fhhhhhhf...
...fhhhhhhf...
..fhhhhhhhhf..
..fhhhffhhhf..
..fhff..ffhf..
.ff........ff.
..............''',
    'sparkle': '''
..........n...
.....n...nin..
.....n....n...
....nin.......
....nin.......
...niiin......
nnniiiiinnn...
...niiin......
....nin....n..
....nin...nin.
.....n.....n..
.....n........
.n............
..............''',
    'x_timer': '''
.....llll.....
......ll......
....hhhhhh....
..hhiiiiiihg..
.hiiiiCiiiihg.
.hiiiiCiiiiig.
hiiiiiCiiiiihg
hiiiiiCiiiiihg
hiiiiiCCCCiihg
hiiiiiiiiiiigg
.hiiiiiiiiigg.
.hhiiiiiiihgg.
..gghhhhhggf..
....ffffff....''',
    'weather_cloudy': '''
..............
.....iiii.....
....iiiiii....
...iiiiiiih...
..iiiiiiihiii.
.iiiiiiiiiiiih
iiiiiiiiiiiihh
iiiiiiiiiiihhh
iihhhhhhhhhhhg
hhhhhhhhhhhggg
.gggggggggggg.
..............
..............
..............''',
    'weather_rain': '''
.....wwww.....
....wwwwww....
...wwwwwwwv...
..wwwwwwwvwww.
.wwwwwwwwwwwwv
wwwwwwwwwwwwvv
wwvvvvvvvvvvvv
.vvvvvvvvvvvu.
..............
..v...v...v...
.vu..vu..vu...
.uu..uu..uu...
....v...v.....
...uu..uu.....''',
    'trophy': '''
..nnmmmmmmll..
nnnnmmmmmmlljj
n.nmnmmmmmll.j
n.nmnmmmmmll.j
nn.mnmmmmmll.j
.nnmnmmmmlljj.
...mmmmmmll...
....mmmmll....
.....mmll.....
......ml......
......ml......
....nmmmll....
...eddddddc...
...bbbbbbbb...''',
    'pig_head': '''
.CD........DC.
CDDFF.ii.FFDDC
CDFFFFiiFFFFDC
.FGFFFiiFFFFF.
FGFFFFiiFFFFFE
FGFkkFiiFkkFFE
FGFkiFiiFkiFFE
FGFkkiiiikkFFE
FFFFiiiiiiFFEE
FFFiiDCCDiiFEE
.FFiiiCCiiiFE.
.EFFiikkiihEE.
..EEhiiiihEE..
....gghhgg....''',
    'kale': '''
....ss..ss....
..ssrrssrrss..
.srrrqrrqrrrs.
.rrqrrssrrqrr.
srrrqrssrqrrrs
rrqrrqssqrrqrq
.rrrqrssrqrrq.
srqrrqssqrrqrq
qrrqrqssqrqrqq
.qqrrqssqrrqq.
..qqqqssqqqp..
....pqssqp....
......ss......
......sr......''',
    'bell_pepper': '''
.......qq.....
......rq......
......rq......
..CCCrrqqCCB..
.DDCCCqqCCCBB.
DDDCCCBCCCCBBA
DiDCCCBCCCCBBA
DiDCCCBCCCBBBA
DDCCCCBCCCBBBA
CDCCCCBCCCBBAA
.CCCCCBCCBBBA.
.CCCCBBCCBBBA.
..BCCB.BBBAA..
...BB...AA....''',
    'carrot': '''
.........r.s..
.......r.rsr.s
.......rrrrrr.
........qrrrrs
......GFFqqrr.
.....GFFFFqqr.
....GFFEFFE...
...GFFFFFFE...
...GFEFFFE....
..GFFFFEE.....
..GFFFFE......
.GFEFEE.......
.FFEE.........
FE............''',
}
ICONS['x_prev'] = '\n'.join(r[::-1] for r in ICONS['x_next'].split('\n'))


def sprite(name):
    rows = ICONS[name].strip('\n').split('\n')
    assert len(rows) == 14 and all(len(r) == 14 for r in rows), (name, len(rows), [i for i, r in enumerate(rows) if len(r) != 14])
    im, d = B.new(16, 16)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c != '.':
                d.point((x + 1, y + 1), KEY[c])
    return B.outline(im)


def build():
    for n in ICONS:
        B.sprites['i_' + n] = sprite(n)


if __name__ == '__main__':
    from PIL import Image
    z, cols = 5, 10
    im = Image.new('RGB', (cols * 90, -(-len(ICONS) // cols) * 90), B.CR2)
    for i, n in enumerate(ICONS):
        s = sprite(n)
        s = s.resize((16 * z, 16 * z), 0)
        im.paste(s, (i % cols * 90 + 5, i // cols * 90 + 5), s)
    im.save(sys.argv[1])
