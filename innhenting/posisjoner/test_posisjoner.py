import unittest

from posisjoner import finn_butikk, samle

BUTIKKER = [
    {"id": "hm", "navn": "H&M"},
    {"id": "kitchn", "navn": "Kitch'n"},
    {"id": "evo", "navn": "EVO", "ikke": ["elsykler"]},
]


def sted(navn, bredde=59.9, lengde=10.7, land="NO", sikkerhet=0.9, status="open"):
    return {
        "names": {"primary": navn},
        "addresses": [{"country": land}],
        "bbox": {"xmin": lengde, "xmax": lengde, "ymin": bredde, "ymax": bredde},
        "confidence": sikkerhet,
        "operating_status": status,
    }


class Test(unittest.TestCase):
    def test_kjenner_igjen_navn(self):
        for navn, ventet in [
            ("H&M", "hm"),
            ("H & M Lagunen", "hm"),
            ("Kitch’n Bergen", "kitchn"),
            ("EVO Bryne", "evo"),
            ("EVO Elsykler", None),
            ("Evolve", None),
            ("Parkering ved H&M", None),
        ]:
            self.assertEqual(finn_butikk(navn, BUTIKKER), ventet, navn)

    def test_siler_bort_stengte_usikre_utenlandske_og_doble(self):
        steder = [
            sted("H&M"),
            sted("H&M Beauty", bredde=59.9002),
            sted("H&M", bredde=60.4),
            sted("H&M", bredde=61, status="permanently_closed"),
            sted("H&M", bredde=62, sikkerhet=0.2),
            sted("H&M", bredde=59.3, land="SE"),
        ]
        self.assertEqual(samle(steder, BUTIKKER), {"hm": [[59.9, 10.7], [60.4, 10.7]]})

    def test_tar_med_faste_punkter(self):
        self.assertEqual(samle([], [{"id": "opera", "navn": "Operaen", "fast": [[59.9, 10.7]]}]), {"opera": [[59.9, 10.7]]})


if __name__ == "__main__":
    unittest.main()
