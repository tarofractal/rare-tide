from collections.abc import Callable
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'art-source' / 'fishing'
ASSETS = ROOT / 'dist' / 'assets'
INK = '#182a3b'
SHADOW = '#233847'
CREAM = '#f8d6a4'
GOLD = '#d99a5d'
CORAL = '#c75e4e'
SEA = '#528582'


def sprite(width: int, height: int):
    image = Image.new('RGBA', (width, height))
    return image, ImageDraw.Draw(image)


def polygon(draw, points, fill, outline=None):
    draw.polygon(points, fill=fill, outline=outline)


def windows(draw, start, end, y, step=7, light='#e4ca9b'):
    for i, x in enumerate(range(start, end, step)):
        draw.rectangle((x, y, x + 3, y + 3), fill=INK)
        draw.rectangle((x + 1, y + 1, x + 2, y + 2), fill=light if i % 5 != 1 else '#657d83')


def rail(draw, left, right, y, color='#c6a787'):
    draw.line((left, y, right, y), fill=color)
    for x in range(left, right + 1, 6):
        draw.line((x, y + 1, x, y + 3), fill=color)


def crate(draw, x, y):
    draw.rectangle((x, y, x + 11, y + 8), fill='#85604e', outline=INK)
    draw.line((x + 1, y + 1, x + 10, y + 1), fill='#dbb17b')
    draw.line((x + 2, y + 2, x + 9, y + 6), fill='#b48966')
    draw.line((x + 2, y + 4, x + 10, y + 4), fill='#aa7957')


def flag(draw, x, y, length=12, color=CORAL):
    draw.line((x, y, x, y + 18), fill='#342f3a')
    polygon(draw, [(x + 1, y + 1), (x + length, y + 1), (x + length - 4, y + 4),
                   (x + length, y + 6), (x + 1, y + 6)], color)
    draw.line((x + 1, y + 1, x + length - 1, y + 1), fill=CREAM)


def raft():
    image, draw = sprite(83, 28)
    polygon(draw, [(3, 14), (12, 11), (71, 11), (81, 15), (82, 20), (75, 24),
                   (10, 24), (1, 21)], '#8a5844', INK)
    polygon(draw, [(7, 13), (70, 12), (79, 15), (76, 18), (7, 18), (3, 16)], '#c69160')
    for i, y in enumerate((15, 18, 21)):
        draw.line((4 + i, y, 78 - i, y), fill=('#e5ad73', '#57414a', '#542f37')[i])
        draw.rectangle((67 + (i % 2) * 3, y - 1, 75, y), fill='#b67d55')
    for x in (12, 36, 65):
        draw.line((x + 3, 12, x, 22), fill='#453c3c', width=3)
        draw.line((x + 3, 12, x, 21), fill='#dfbf8d')
        draw.point((x + 3, 15), fill='#f3d4a0')
    for x in (9, 24, 30, 43, 59, 73):
        draw.line((x, 16, x + 2, 16), fill='#735145')
    crate(draw, 24, 6)
    draw.rectangle((38, 9, 43, 13), fill='#719284', outline=INK)
    flag(draw, 17, 1, 11, '#5c9b95')
    draw.line((10, 24, 72, 24), fill='#4a4145')
    return image


def wooden():
    image, draw = sprite(110, 45)
    polygon(draw, [(3, 24), (20, 25), (37, 23), (71, 23), (93, 23), (107, 17), (108, 24),
                   (102, 35), (94, 40), (19, 40), (9, 35)], '#986752', INK)
    polygon(draw, [(7, 26), (41, 26), (89, 25), (105, 20), (102, 27), (92, 32),
                   (17, 34), (10, 30)], '#cc9564')
    draw.line([(9, 27), (47, 28), (91, 25), (105, 22)], fill=CREAM, width=2)
    draw.line([(12, 34), (88, 33), (100, 30)], fill='#553e42')
    draw.line((23, 37, 90, 36), fill='#b27955')
    draw.line((28, 39, 80, 39), fill='#57434d')
    for x, y in ((18, 32), (23, 34), (38, 31), (46, 34), (75, 31), (84, 34), (95, 29)):
        draw.line((x, y, x + 6, y), fill='#76544e')
    rail(draw, 78, 96, 20)
    crate(draw, 62, 16)
    draw.rectangle((27, 10, 54, 24), fill='#72968d', outline=INK)
    draw.rectangle((25, 8, 56, 11), fill='#315a61', outline=INK)
    draw.line((25, 8, 55, 8), fill='#9cb0a0')
    draw.rectangle((31, 13, 41, 19), fill=SHADOW)
    draw.rectangle((43, 13, 50, 20), fill=SHADOW)
    draw.line((32, 14, 39, 14), fill='#d9b991')
    draw.line((44, 14, 48, 14), fill='#d9b991')
    flag(draw, 41, 1, 12)
    return image


def sailboat():
    image, draw = sprite(141, 83)
    polygon(draw, [(3, 59), (25, 60), (62, 58), (101, 58), (135, 54), (139, 50),
                   (137, 62), (127, 72), (116, 76), (23, 77), (12, 71)], '#294c5b', INK)
    polygon(draw, [(6, 61), (33, 63), (117, 60), (136, 55), (132, 63),
                   (120, 69), (24, 72), (13, 66)], '#5a858e')
    draw.line([(6, 61), (44, 63), (111, 60), (137, 54)], fill=CREAM, width=2)
    draw.line([(19, 71), (112, 70), (123, 67)], fill='#cf786c')
    draw.line((32, 74, 112, 73), fill='#426672')
    rail(draw, 109, 129, 54, '#e0c8a6')
    draw.rectangle((43, 50, 91, 59), fill='#e0b68b', outline=INK)
    draw.rectangle((48, 49, 85, 51), fill=CREAM)
    windows(draw, 49, 88, 53, 7, '#e0cbac')
    draw.line((67, 3, 67, 59), fill='#63464a', width=2)
    polygon(draw, [(65, 7), (65, 47), (31, 46), (13, 49), (24, 40), (43, 18)], '#eedabe', '#685764')
    polygon(draw, [(63, 13), (63, 43), (33, 43), (24, 45), (44, 34)], '#cfb7ab')
    polygon(draw, [(70, 6), (104, 24), (125, 42), (111, 43), (88, 41), (70, 46)], '#f4e2c2', '#675664')
    polygon(draw, [(74, 11), (104, 28), (119, 39), (103, 38), (96, 31), (76, 27)], '#efb187')
    polygon(draw, [(76, 31), (91, 35), (110, 40), (93, 39), (78, 42)], '#d8c6b0')
    draw.line([(24, 41), (45, 30), (65, 27)], fill='#a99195')
    draw.line([(70, 16), (88, 22), (105, 31)], fill='#faedd0')
    draw.line((69, 46, 102, 43), fill='#887366')
    flag(draw, 67, 1, 15)
    return image


def trawler():
    image, draw = sprite(165, 75)
    polygon(draw, [(2, 46), (32, 46), (77, 49), (121, 47), (148, 45), (163, 39),
                   (161, 53), (154, 62), (140, 67), (18, 67), (8, 59)], '#2c6366', INK)
    polygon(draw, [(7, 50), (68, 52), (140, 48), (160, 43), (157, 53),
                   (141, 59), (19, 61), (10, 55)], '#559790')
    draw.line([(6, 48), (71, 50), (135, 47), (160, 42)], fill='#e3c195', width=2)
    draw.line([(18, 62), (139, 61), (149, 59)], fill='#c66e58', width=2)
    draw.line((27, 65, 140, 64), fill='#3c6971')
    rail(draw, 128, 150, 44, '#c1b291')
    for x in (26, 47, 111, 139):
        draw.ellipse((x, 50, x + 6, 56), fill=INK)
        draw.ellipse((x + 1, 51, x + 5, 55), fill='#536777')
    draw.rectangle((64, 24, 109, 49), fill='#e2bd94', outline=INK)
    draw.rectangle((72, 20, 111, 29), fill='#8ba19a', outline=INK)
    draw.rectangle((60, 25, 113, 27), fill='#566b6f', outline=INK)
    draw.rectangle((71, 30, 105, 36), fill='#3c5964')
    for x in range(74, 105, 8):
        draw.rectangle((x, 31, x + 4, 34), fill='#edc98b')
    draw.rectangle((84, 38, 98, 47), fill='#9a806e')
    draw.line((85, 39, 93, 39), fill=CREAM)
    draw.rectangle((72, 14, 78, 23), fill='#955c57', outline=INK)
    draw.line((73, 15, 77, 15), fill=CREAM)
    draw.line((94, 4, 94, 23), fill=INK, width=2)
    draw.line((85, 9, 101, 9), fill=SHADOW)
    flag(draw, 94, 2, 11, '#d19658')
    draw.line([(19, 46), (23, 16), (52, 21), (57, 47)], fill='#706056', width=2)
    draw.line([(23, 17), (45, 12), (55, 23)], fill='#dbb58b')
    draw.line((30, 19, 28, 39), fill='#726e6b')
    draw.line((49, 22, 49, 41), fill='#726e6b')
    for x in (19, 29, 44, 54, 115):
        crate(draw, x, 40)
    return image


def liner():
    image, draw = sprite(218, 95)
    polygon(draw, [(3, 62), (18, 62), (28, 64), (154, 64), (185, 61), (216, 56), (214, 66),
                   (205, 77), (190, 85), (26, 85), (13, 80), (6, 73)], '#253c57', INK)
    polygon(draw, [(8, 65), (42, 68), (153, 67), (190, 63), (212, 58), (210, 67),
                   (194, 74), (27, 79), (15, 74)], '#456476')
    draw.line([(6, 64), (37, 68), (154, 67), (190, 63), (214, 58)], fill='#f1cc9a', width=2)
    draw.line([(15, 77), (54, 80), (191, 76), (207, 70)], fill='#b97665', width=2)
    draw.line((36, 83, 179, 82), fill='#7d6470')
    windows(draw, 37, 188, 71, 8, '#b69d7c')
    for left, top, right, bottom, color in (
        (18, 50, 180, 65, '#d2b89e'), (33, 38, 163, 52, '#e4ccad'),
        (52, 29, 143, 40, '#f3d9b3'), (71, 24, 129, 31, '#e4c2a2')
    ):
        draw.rectangle((left, top, right, bottom), fill=color, outline=INK)
        draw.line((left + 1, top + 1, right - 1, top + 1), fill='#fbdfb6')
        windows(draw, left + 5, right - 3, top + 4, 7, '#e5b477')
    for x in (68, 105):
        polygon(draw, [(x, 24), (x + 3, 8), (x + 19, 8), (x + 16, 24)], '#b46c62', INK)
        draw.line((x + 4, 9, x + 18, 9), fill=SHADOW, width=3)
        draw.line((x + 6, 13, x + 5, 20), fill='#df947b', width=3)
    for x in (42, 135, 157):
        draw.line((x, 20, x, 38), fill='#524a50')
    draw.line((42, 20, 135, 24), fill='#8a777b')
    flag(draw, 157, 8, 14, '#648f93')
    rail(draw, 24, 40, 47)
    rail(draw, 177, 204, 59)
    for x in range(48, 149, 22):
        draw.rectangle((x, 56, x + 14, 60), fill='#b96d56', outline='#866254')
        draw.line((x + 1, 56, x + 13, 56), fill='#f4c094')
    return image


def dreadnought():
    image, draw = sprite(258, 96)
    polygon(draw, [(2, 63), (22, 65), (92, 64), (182, 65), (235, 61), (256, 54), (253, 66),
                   (240, 78), (223, 86), (28, 86), (15, 82), (5, 75)], '#2a4653', INK)
    polygon(draw, [(7, 68), (32, 70), (180, 68), (227, 65), (251, 58),
                   (247, 68), (227, 76), (28, 80), (12, 75)], '#7c9a9b')
    draw.line([(8, 66), (31, 69), (186, 67), (229, 64), (254, 56)], fill='#c1c9b6', width=2)
    draw.line([(18, 78), (75, 80), (223, 77), (240, 71)], fill='#4d707a', width=2)
    draw.line((29, 84, 220, 83), fill='#9b6f61')
    draw.line((42, 86, 204, 85), fill=INK)
    for left, right, y in ((32, 74, 61), (181, 198, 61), (221, 241, 59)):
        rail(draw, left, right, y, '#9dafaa')
    for x, y in ((52, 75), (79, 75), (119, 74), (154, 74), (186, 72), (215, 71), (233, 67)):
        draw.rectangle((x, y, x + 3, y + 1), fill='#3d5a67')
    for left, top, right, bottom, color in (
        (79, 50, 181, 66, '#789292'), (86, 41, 169, 53, '#a1ad9f'),
        (99, 30, 151, 44, '#9daaa0'), (106, 21, 139, 34, '#aeb9a9'),
        (111, 15, 132, 22, '#687e85')
    ):
        draw.rectangle((left, top, right, bottom), fill=color, outline=INK)
        draw.line((left + 1, top + 1, right - 1, top + 1), fill='#cdd2bd')
        windows(draw, left + 4, right - 4, top + 4, 7, '#c0ad8f')
    draw.rectangle((152, 26, 163, 42), fill='#647d86', outline=INK)
    draw.rectangle((149, 24, 165, 28), fill=SHADOW, outline=INK)
    draw.line((115, 2, 115, 18), fill='#273e48', width=2)
    draw.line((105, 7, 128, 7), fill='#344c57')
    draw.line((105, 8, 105, 16), fill='#586e76')
    flag(draw, 121, 2, 14, '#b67b70')
    for x, y, direction in ((43, 56, -1), (70, 52, -1), (180, 55, 1), (216, 54, 1)):
        polygon(draw, [(x - 6, y + 2), (x + 5, y), (x + 11, y + 3), (x + 11, y + 8),
                       (x - 7, y + 8)], '#879a9c', INK)
        draw.line((x, y + 4, x + direction * 18, y + 2), fill='#4e6774', width=2)
        draw.line((x - 3, y + 2, x + 6, y + 2), fill='#bec3b1')
    return image


def angler():
    sheet, _ = sprite(80, 27)
    for state in range(4):
        image, draw = sprite(20, 27)
        polygon(draw, [(6, 18), (12, 18), (13, 24), (16, 24), (17, 26), (10, 26),
                       (9, 22), (7, 25), (3, 25), (3, 23)], '#3b5868', INK)
        draw.line((5, 23, 7, 22), fill='#7b9093')
        polygon(draw, [(5, 10), (10, 10), (13, 15), (11, 21), (4, 21), (3, 16)], '#a45947', INK)
        draw.rectangle((5, 14, 10, 19), fill='#db9560')
        draw.rectangle((5, 14, 6, 18), fill='#f0bd7b')
        draw.line((4, 19, 10, 20), fill='#734f4c')
        elbow = (13, 16 - state)
        hand_y = 16 - state * 2
        draw.line([(8, 14), elbow, (17, hand_y)], fill=INK, width=4)
        draw.line([(8, 14), elbow, (17, hand_y)], fill='#d88c52', width=2)
        draw.rectangle((16, hand_y - 1, 18, hand_y + 1), fill='#f0b884')
        polygon(draw, [(5, 4), (10, 3), (14, 6), (14, 9), (16, 10), (14, 12),
                       (9, 12), (5, 9)], '#d19065', INK)
        draw.rectangle((10, 6, 13, 10), fill='#f2be8f')
        draw.point((13, 7), fill='#292c3c')
        draw.point((12, 10), fill='#d78468')
        polygon(draw, [(5, 4), (6, 1), (11, 1), (14, 3), (14, 5), (17, 5), (17, 7),
                       (4, 7), (3, 6)], '#d39859', INK)
        draw.line((6, 2, 10, 2), fill='#f4be7c')
        draw.line((5, 5, 14, 5), fill='#f3d095')
        draw.point((8, 8), fill='#4b3743')
        if state == 1:
            # Lean against the rod, with the back foot firmly on the deck.
            body = image.crop((0, 0, 16, 21))
            image.paste((0, 0, 0, 0), (0, 0, 16, 21))
            image.paste(body, (-2, 1), body)
            draw.line([(7, 19), (3, 23), (1, 25), (7, 25)], fill=INK, width=3)
            draw.line([(7, 19), (4, 23), (2, 24), (6, 24)], fill='#587480', width=2)
            draw.line([(9, 16), (14, 15), (17, 14)], fill='#d88c52', width=2)
        elif state == 3:
            # Sag a few pixels when a soggy boot comes up.
            head = image.crop((1, 0, 17, 12))
            image.paste((0, 0, 0, 0), (1, 0, 17, 10))
            image.paste(head, (2, 3), head)
            draw.line([(7, 15), (13, 18), (17, 17)], fill=INK, width=3)
            draw.line([(7, 15), (13, 18), (17, 17)], fill='#d88c52', width=2)
        sheet.paste(image, (state * 20, 0))
    return sheet


def small_fish(palette, body_height=19, long_fins=False):
    bright, top, lower, fin = palette
    image, draw = sprite(54, 38)
    end = 22 + body_height // 2
    start = 22 - body_height // 2
    polygon(draw, [(17, 21), (4, 11), (1, 11), (6, 21), (1, 32), (5, 32), (19, 25)], fin, INK)
    draw.line([(3, 14), (12, 20), (9, 27)], fill=lower)
    polygon(draw, [(21, start + 2), (25, start - 4), (35, start - 2), (39, start + 4)], fin, INK)
    polygon(draw, [(18, 22), (24, start + 3), (33, start), (42, start + 2), (50, 18),
                   (52, 22), (47, 26), (42, end), (31, end), (22, end - 4)], top, INK)
    polygon(draw, [(20, 23), (29, 20), (40, 21), (50, 20), (49, 23), (42, end - 1),
                   (31, end - 1), (25, end - 3)], lower)
    draw.line([(22, 20), (29, start + 4), (39, start + 2), (45, start + 4)], fill=bright)
    polygon(draw, [(35, 23), (53 if long_fins else 43, 29), (34 if long_fins else 33, 35),
                   (28, 27)], fin, INK)
    draw.line([(35, 24), (45 if long_fins else 39, 28), (34, 31 if long_fins else 29)], fill=bright)
    draw.ellipse((43, 17, 47, 21), fill=bright)
    draw.rectangle((45, 18, 46, 19), fill=INK)
    draw.point((45, 18), fill=CREAM)
    draw.line((48, 23, 51, 22), fill=INK)
    for i in range(8):
        x, y = 24 + i % 4 * 4, 19 + i // 4 * 4
        draw.point((x + i // 4, y), fill=bright)
    return image


def empty_can():
    image, draw = sprite(54, 46)
    polygon(draw, [(10, 13), (15, 6), (31, 4), (39, 9), (41, 13), (41, 19),
                   (44, 33), (40, 40), (20, 42), (14, 37), (15, 28)], '#64818a', INK)
    polygon(draw, [(13, 14), (21, 17), (36, 14), (39, 20), (42, 33), (33, 39), (19, 38), (18, 27)], '#93a6a5')
    polygon(draw, [(16, 19), (28, 22), (39, 18), (41, 30), (34, 35), (19, 32)], '#a26e56')
    polygon(draw, [(17, 21), (28, 25), (37, 21), (39, 28), (30, 31), (20, 28)], '#bd9574')
    draw.ellipse((10, 5, 40, 17), fill='#c1c2aa', outline=INK, width=2)
    draw.ellipse((15, 8, 36, 14), fill='#536474')
    draw.ellipse((24, 8, 33, 13), outline='#e2e0c0', width=2)
    draw.line([(16, 28), (25, 29), (28, 33), (34, 32)], fill='#566574', width=2)
    draw.line([(18, 36), (25, 39), (40, 36)], fill='#c7c8b3', width=2)
    draw.line((22, 20, 27, 22), fill='#ddc4a7', width=2)
    return image


def old_boot():
    image, draw = sprite(56, 46)
    polygon(draw, [(31, 3), (49, 6), (49, 13), (43, 24), (42, 34), (39, 41),
                   (12, 42), (5, 38), (4, 33), (9, 29), (20, 28), (27, 25), (28, 12)], '#664b4d', INK)
    polygon(draw, [(33, 8), (46, 11), (41, 24), (39, 32), (35, 36), (11, 37),
                   (8, 34), (14, 30), (25, 30), (31, 24)], '#8d6c60')
    polygon(draw, [(6, 34), (13, 37), (37, 35), (41, 29), (40, 38), (36, 40), (12, 41), (6, 38)], '#364654')
    draw.line([(10, 38), (22, 39), (35, 37)], fill='#6a7473', width=2)
    draw.line([(33, 13), (34, 24), (29, 30), (23, 31)], fill='#bc9271', width=2)
    draw.ellipse((30, 3, 49, 13), fill='#b49a76', outline=INK, width=2)
    draw.ellipse((34, 5, 45, 10), fill='#414453')
    draw.line([(30, 20), (35, 22), (37, 26)], fill='#523f46', width=2)
    draw.line([(12, 32), (19, 31), (23, 32)], fill='#aeb58d', width=2)
    return image


def manta():
    image, draw = sprite(103, 62)
    polygon(draw, [(2, 30), (16, 18), (25, 16), (42, 26), (52, 23), (65, 8), (90, 4),
                   (101, 7), (90, 15), (83, 33), (73, 42), (68, 51), (60, 53), (51, 47),
                   (42, 47), (23, 38), (8, 35)], '#526b91', INK)
    polygon(draw, [(6, 30), (22, 21), (37, 31), (52, 32), (66, 19), (88, 8),
                   (75, 28), (67, 38), (51, 42), (33, 38)], '#849caf')
    polygon(draw, [(15, 30), (32, 32), (53, 38), (68, 34), (61, 47), (52, 46), (37, 43)], '#b1c3c1')
    draw.line([(49, 43), (32, 47), (22, 55), (13, 58), (6, 55)], fill=INK, width=3)
    draw.line([(49, 43), (32, 47), (22, 55), (13, 57), (6, 55)], fill='#607a98')
    draw.line([(22, 24), (36, 30), (48, 32)], fill='#c9d1c3')
    draw.line([(64, 29), (72, 18), (86, 11)], fill='#b7c8cb')
    draw.ellipse((64, 41, 68, 45), fill=INK)
    draw.point((65, 42), fill='#eddfbb')
    draw.ellipse((54, 42, 57, 45), fill=INK)
    return image


def squid():
    image, draw = sprite(111, 71)
    for i, points in enumerate((
        [(50, 39), (37, 45), (21, 45), (10, 40), (4, 43)],
        [(50, 40), (36, 51), (23, 50), (17, 57), (6, 59)],
        [(51, 42), (40, 57), (33, 57), (16, 64), (6, 63)],
        [(53, 42), (47, 59), (39, 64), (26, 69)],
        [(49, 40), (33, 40), (18, 34), (4, 31)],
        [(51, 40), (29, 35), (17, 26), (7, 27)]
    )):
        draw.line(points, fill=INK, width=6)
        draw.line(points, fill=('#c3707b', '#e7a376', '#a96379')[i % 3], width=3)
    polygon(draw, [(44, 41), (49, 27), (60, 20), (76, 14), (97, 6), (106, 6),
                   (107, 11), (100, 26), (80, 42), (58, 49), (48, 46)], '#b46d79', INK)
    polygon(draw, [(64, 23), (87, 8), (109, 2), (105, 12), (84, 19)], '#d58b79', INK)
    polygon(draw, [(86, 30), (95, 16), (109, 4), (110, 17), (99, 25)], '#ca7575', INK)
    polygon(draw, [(54, 29), (75, 20), (95, 13), (91, 24), (75, 35), (54, 42), (47, 38)], '#e6a78a')
    draw.line([(56, 30), (71, 25), (85, 20)], fill='#f5c09c', width=2)
    draw.ellipse((45, 33, 54, 42), fill=INK)
    draw.ellipse((47, 34, 53, 40), fill='#e7be92')
    draw.ellipse((49, 35, 52, 38), fill=INK)
    return image


def tide_mark():
    image, draw = sprite(32, 32)
    polygon(draw, [(9, 1), (23, 1), (30, 8), (30, 23), (22, 30), (9, 30), (1, 23), (1, 9)],
            '#1f3947', '#cf9e6a')
    draw.line((10, 2, 21, 2), fill='#edd09b')
    polygon(draw, [(5, 13), (10, 16), (15, 11), (23, 11), (28, 16), (23, 21), (16, 21),
                   (10, 18), (5, 21)], '#e5b674')
    draw.line((15, 12, 22, 12), fill='#f7dcaa')
    draw.rectangle((23, 14, 24, 15), fill='#263746')
    draw.point((13, 4), fill='#e9b578')
    draw.line((8, 25, 12, 25), fill='#578b8f')
    draw.line((14, 25, 21, 25), fill='#7eaeaa')
    return image


def save_ocean():
    backdrop = Image.open(SOURCE / 'sunset.png').convert('RGB')
    width, height = backdrop.size
    horizon = round(height * .506)
    for filename, region in (
        ('ocean-sky.webp', (0, 0, width, horizon)),
        ('ocean-water.webp', (0, horizon, width, height))
    ):
        image = backdrop.crop(region)
        image = image.resize((672, round(image.height * 672 / width)), Image.Resampling.NEAREST)
        image.save(ASSETS / filename, lossless=True, method=6)


def save_legendary():
    atlas = Image.open(SOURCE / 'legendary.png').convert('RGBA')
    for name, left, right, span in (
        ('coelacanth', 0, 529, 150), ('oarfish', 529, 913, 101), ('whale', 913, 1536, 181)
    ):
        source = atlas.crop((left, 0, right, atlas.height))
        alpha = source.getchannel('A').point(lambda value: 255 if value >= 176 else 0)
        source.putalpha(alpha)
        image = source.crop(alpha.getbbox())
        image = image.resize((span, round(image.height * span / image.width)), Image.Resampling.NEAREST)
        image.save(ASSETS / 'fish' / (name + '.png'), optimize=True)


def save_sprites(directory: str, sprites: dict[str, Callable[[], Image.Image]]):
    for name, draw in sprites.items():
        draw().save(ASSETS / directory / (name + '.png'), optimize=True)


def main():
    for name in ('boats', 'fish'):
        (ASSETS / name).mkdir(parents=True, exist_ok=True)
    save_ocean()
    save_legendary()
    save_sprites('boats', {
        'raft': raft, 'wooden': wooden, 'sailboat': sailboat,
        'trawler': trawler, 'liner': liner, 'dreadnought': dreadnought
    })
    save_sprites('fish', {
        'empty-can': empty_can,
        'old-boot': old_boot,
        'aji': lambda: small_fish(('#d2cc98', '#668a8b', '#a6bfba', '#7e8887'), 15),
        'sardine': lambda: small_fish(('#c4d8d9', '#6787a7', '#9bbac4', '#628aa5'), 13),
        'mackerel': lambda: small_fish(('#b8d3ba', '#487b78', '#83a9b0', '#648a85'), 17),
        'rockfish': lambda: small_fish(('#f0a06d', '#a65e55', '#d18667', '#a86158'), 22),
        'seabream': lambda: small_fish(('#ffd3a0', '#b5666d', '#e8a98e', '#df8e80'), 21),
        'flyingfish': lambda: small_fish(('#d5e4cd', '#4f7f93', '#8eabc2', '#7b9eb9'), 15, True),
        'manta': manta,
        'squid': squid
    })
    angler().save(ASSETS / 'angler.png', optimize=True)
    tide_mark().save(ASSETS / 'tide-mark.png', optimize=True)


if __name__ == '__main__':
    main()
