// A worked example, produced by running the investigate function over the real pages on
// 26 Dec 2026: the grades and "wording confirmed" marks are the output of the rules, not hand-set.
// When the app turned to conspiracy theories the query was reworded as the theory, and each
// claim's role, the origin and the kernel were written by hand from the same documents. The
// verdict and the "contradicted" marks are the output of the rules (see tests/).
export const SAMPLE_CASE = {
  "id": "example",
  "query": "The original Nashville Parthenon was a permanent, fire-proof building, and that history has been hidden",
  "lens": "history",
  "verdict": "partly",
  "finding": "The documents agree that the 1897 Parthenon had brick walls and was described at the time as fire-proof, and that its plaster exterior decayed until the city rebuilt it in concrete. None of them records a fire, granite, or an attempt to hide the original.",
  "summary": "A guidebook printed for the 1897 Tennessee Centennial Exposition sets the Parthenon apart from the other main buildings: they were staff on a heavy frame, while the Parthenon had brick walls and a roof of steel and glass, and was called fire-proof to protect the art inside. The museum that runs the building today describes it as plaster, wood and brick, built to be temporary like the rest of the fair. These accounts differ in emphasis more than in fact. The museum's own history says the 1897 brick walls were kept and built into the concrete reconstruction of 1920 to 1931, and the state archive says brick was added to guard the artwork from fire. What decayed was the plaster coating and sculpture. The claim that the first building burned, and the claim that it was granite, appear in none of the documents.",
  "case_against": "The official account is not that the building burned. Every source here gives the same reason for the rebuild: the plaster exterior of a building meant to last six months was falling apart by 1915, and in 1920 the city chose to rebuild rather than demolish. Fire-proof and temporary are not opposites: a gallery holding borrowed paintings needed protection from fire for the length of the fair. The brick walls that made it fire-proof are described openly by the museum and the state archive, which is hard to square with a hidden history.",
  "origin": "None of the documents found records where the theory was first stated. The versions of it that say the first building burned down, or that it was built of granite, appear in no dated source here, so they cannot be traced to an author or a year.",
  "kernel": "A guidebook printed for the 1897 exposition says the Parthenon, unlike the other main buildings, had brick walls and a roof of steel and glass, and calls it fire-proof. The state archive and the museum that runs the building both confirm the brick.",
  "open_questions": [
    "Where does the account that the original burned down come from? A dated source making that statement would let it be tested.",
    "Which manual 'given to guests' mentions granite? The 1897 Official Guide and the Wayne Hand-Book are scanned online; neither passage found here says granite.",
    "What do the 1895 to 1897 building specifications and the contractor's records say about the walls, roof and columns?",
    "What did Nashville newspapers report about the building's condition between 1898 and 1920?"
  ],
  "documents": [
    {
      "id": "d1",
      "title": "The Wayne hand-book of Nashville, and the Tennessee centennial exposition ... A complete guide-book for tourists ..",
      "author": "",
      "date": "1897",
      "kind": "primary",
      "origin": "archive",
      "url": "https://archive.org/details/waynehandbookofn00ftwa",
      "status": "ok",
      "passages": [
        {
          "text": "The buildings are grouped in close proximity, thereby avoiding the long stretches of intervening space that has made sight seeing most tiresome at other exposi- tions. All the main buildings are finished in staff, with heavy frame construction, except the Parthenon, the walls of which are brick and the roof steel and glass.",
          "locator": "scanned text",
          "check": "found"
        },
        {
          "text": "The dome will be illuminated, within and without, in ever changing colors, and from the hand of Mercury, over the main entrance, will be suspended an electric torch to guide the visitor to to these wonders of the crafts. Parthenon — Fine Arts, History, etc. In otiter form an exact reproduction of the Parthenon as it stood on the Acropolis at Athens 400 B. C. Fire-proof for the protection of the man^^ treasures it will con- tain.",
          "locator": "scanned text",
          "check": "found"
        },
        {
          "text": "'I MANrFA( TURER.S OF I STAR WHITE LIME i>i:afi:i!s in Sand, Laths, Hair, Fibre, Cement, Plasteij of Paris, Fire Clay, Fire Brick, Sewer Pipe, all kinds of Building Material. A(iENTS FOR Acme Cement Plaster In use on l^AKTHKNON, WOMAN'S HI ILI>lN(i :iii.i MACHINKRY IIALI Two and Three-Ply Felt Roofing.",
          "locator": "scanned text",
          "check": "found"
        }
      ]
    },
    {
      "id": "d2",
      "title": "A Guide to the Centennial",
      "author": "Tennessee State Library & Archives",
      "date": "",
      "kind": "official",
      "origin": "web",
      "url": "https://digitaltennessee.tnsos.gov/exhibit/tennessee-centennial-exposition/a-guide-to-the-centennial/",
      "status": "ok",
      "passages": [
        {
          "text": "they also fortified the structure with bricks to prevent fire from destroying the artwork inside",
          "locator": "",
          "check": "found"
        },
        {
          "text": "near-perfect replica of the temple in Athens, Greece",
          "locator": "",
          "check": "found"
        }
      ]
    },
    {
      "id": "d3",
      "title": "Mission & History",
      "author": "The Parthenon, Metro Nashville Parks & Recreation",
      "date": "",
      "kind": "official",
      "origin": "web",
      "url": "https://www.nashvilleparthenon.com/history",
      "status": "ok",
      "passages": [
        {
          "text": "The Parthenon, made of plaster, wood and brick, is the first building to begin construction for the Tennessee Centennial Exposition.",
          "locator": "Timeline, 1895",
          "check": "found"
        },
        {
          "text": "Although built to be temporary, as were all the buildings of the Centennial",
          "locator": "",
          "check": "found"
        },
        {
          "text": "The exterior coating, sculpture and decorative work were made of plaster and soon deteriorated.",
          "locator": "",
          "check": "found"
        },
        {
          "text": "the brick walls and non load-bearing columns of the 1897 building were retained and incorporated into the new construction",
          "locator": "",
          "check": "found"
        },
        {
          "text": "in 1920 the city was forced to a permanent solution: tear it down or rebuild it in lasting materials",
          "locator": "",
          "check": "found"
        },
        {
          "text": "the Park Board purchased from the Victoria and Albert Museum a set of casts of the original marble fragments",
          "locator": "",
          "check": "found"
        }
      ]
    }
  ],
  "claims": [
    {
      "id": "c1",
      "text": "The 1897 Parthenon had brick walls.",
      "role": "theory",
      "grade": "verified",
      "grade_note": "",
      "contradicted": false,
      "reason": "A guidebook from the time, the state archive and the museum that runs the building all say so.",
      "supports": [
        "d1",
        "d2",
        "d3"
      ],
      "disputes": [],
      "would_settle": "Already settled by three sources; the 1890s building specifications would add detail."
    },
    {
      "id": "c2",
      "text": "In 1897 the Parthenon was described as fire-proof, to protect the art shown inside.",
      "role": "theory",
      "grade": "verified",
      "grade_note": "",
      "contradicted": false,
      "reason": "The Wayne Hand-Book calls it fire-proof in print, and the state archive independently says brick was added to keep fire from the artwork.",
      "supports": [
        "d1",
        "d2"
      ],
      "disputes": [],
      "would_settle": "The exposition's own insurance or fire-safety records."
    },
    {
      "id": "c3",
      "text": "The 1897 building was put up as a temporary exposition building, and its plaster exterior deteriorated.",
      "role": "record",
      "grade": "verified",
      "grade_note": "",
      "contradicted": false,
      "reason": "The museum and the state archive both describe temporary materials and plaster; the handbook carries a supplier's notice of plaster in use on the Parthenon.",
      "supports": [
        "d3",
        "d2",
        "d1"
      ],
      "disputes": [],
      "would_settle": "Dated photographs of the exterior between 1898 and 1920."
    },
    {
      "id": "c4",
      "text": "The city rebuilt the Parthenon in concrete from 1920 because the plaster had decayed, not because of a fire.",
      "role": "record",
      "grade": "debated",
      "grade_note": "Moved down from Verified: only one independent source supports it.",
      "contradicted": false,
      "reason": "The museum's history gives decay as the reason and dates the decision to 1920.",
      "supports": [
        "d3"
      ],
      "disputes": [],
      "would_settle": "The 1920 Park Board minutes recording the decision."
    },
    {
      "id": "c5",
      "text": "Part of the 1897 structure still stands inside today's building.",
      "role": "record",
      "grade": "debated",
      "grade_note": "Moved down from Verified: only one independent source supports it.",
      "contradicted": false,
      "reason": "The museum states that the 1897 brick walls and some columns were kept and built into the reconstruction.",
      "supports": [
        "d3"
      ],
      "disputes": [],
      "would_settle": "The reconstruction drawings by architect Russell Hart."
    },
    {
      "id": "c6",
      "text": "Describing the 1897 Parthenon as a wood-and-plaster temporary building understates how solidly it was built.",
      "role": "theory",
      "grade": "debated",
      "grade_note": "",
      "contradicted": false,
      "reason": "The 1897 handbook singles it out as brick, steel and glass, unlike the staff-on-frame buildings around it; the museum's summary lists plaster and wood first and stresses that it was temporary.",
      "supports": [
        "d1",
        "d2"
      ],
      "disputes": [
        "d3"
      ],
      "would_settle": "The original construction contract, listing materials and quantities."
    },
    {
      "id": "c7",
      "text": "The original 1897 Parthenon burned down.",
      "role": "theory",
      "grade": "speculation",
      "grade_note": "",
      "contradicted": false,
      "reason": "No document found here says the building burned. The museum's account is that it was rebuilt because its plaster decayed.",
      "supports": [],
      "disputes": [
        "d3"
      ],
      "would_settle": "Any dated newspaper, city record or museum statement reporting a fire."
    },
    {
      "id": "c8",
      "text": "The original was built of granite.",
      "role": "theory",
      "grade": "speculation",
      "grade_note": "",
      "contradicted": true,
      "reason": "No passage found here mentions granite in the Parthenon. The 1897 handbook says brick, steel and glass; the museum says plaster, wood and brick.",
      "supports": [],
      "disputes": [
        "d1",
        "d3"
      ],
      "would_settle": "The page of the guest manual that names granite."
    },
    {
      "id": "c9",
      "text": "The record of the original building has been deliberately changed or hidden.",
      "role": "theory",
      "grade": "speculation",
      "grade_note": "",
      "contradicted": true,
      "reason": "This is a claim about intent, and no document shows it. The differing descriptions are all public, including on the museum's own website and in the state archive.",
      "supports": [],
      "disputes": [
        "d2",
        "d3"
      ],
      "would_settle": "Evidence that a record was altered, withdrawn or contradicted by an earlier version of itself."
    }
  ],
  "contradictions": [
    {
      "id": "x1",
      "title": "What was the 1897 Parthenon made of?",
      "a": {
        "doc": "d1",
        "quote": "except the Parthenon, the walls of which are brick and the roof steel and glass",
        "check": "found"
      },
      "b": {
        "doc": "d3",
        "quote": "The Parthenon, made of plaster, wood and brick",
        "check": "found"
      },
      "conflict": "The 1897 handbook names the Parthenon as the one main building that was not staff on a frame, and lists brick, steel and glass. The museum's timeline lists plaster and wood first and counts it among the temporary buildings.",
      "ordinary_explanation": "Both can describe the same building: brick walls and a steel-and-glass roof, covered and decorated in plaster, with wood inside. The museum's own history says the 1897 brick walls were kept in the rebuild."
    },
    {
      "id": "x2",
      "title": "Fire-proof, or temporary?",
      "a": {
        "doc": "d1",
        "quote": "Fire-proof for the protection of the ... treasures",
        "check": "found"
      },
      "b": {
        "doc": "d3",
        "quote": "Although built to be temporary, as were all the buildings of the Centennial",
        "check": "found"
      },
      "conflict": "One source stresses that the building was made to resist fire; the other that it was never meant to last.",
      "ordinary_explanation": "The two are compatible. A gallery of borrowed paintings needed fire protection for the six months of the fair. The state archive says the brick was added for exactly that reason."
    }
  ],
  "entities": [
    {
      "id": "e1",
      "label": "Parthenon of 1897",
      "type": "work",
      "description": "The Fine Arts building of the Tennessee Centennial Exposition, a replica of the Athenian temple."
    },
    {
      "id": "e2",
      "label": "Rebuilt Parthenon (1920-1931)",
      "type": "work",
      "description": "The permanent concrete reconstruction that stands in Centennial Park today."
    },
    {
      "id": "e3",
      "label": "Tennessee Centennial Exposition",
      "type": "event",
      "description": "The 1897 fair in Nashville for which the Parthenon was built."
    },
    {
      "id": "e4",
      "label": "Parthenon, Athens",
      "type": "work",
      "description": "The temple on the Acropolis that the Nashville building reproduces."
    },
    {
      "id": "e5",
      "label": "W. C. Smith",
      "type": "person",
      "description": "Named in the 1897 handbook as architect of the Parthenon."
    },
    {
      "id": "e6",
      "label": "The Wayne Hand-Book",
      "type": "work",
      "description": "An 1897 guidebook for visitors to Nashville and the exposition."
    },
    {
      "id": "e7",
      "label": "City of Nashville",
      "type": "institution",
      "description": "Decided in 1920 to rebuild the Parthenon in lasting materials."
    },
    {
      "id": "e8",
      "label": "The Parthenon museum",
      "type": "institution",
      "description": "The city museum, run by Metro Nashville Parks, that publishes the building's history."
    },
    {
      "id": "e9",
      "label": "Tennessee State Library & Archives",
      "type": "institution",
      "description": "Holds photographs of the exposition and publishes an online guide to it."
    },
    {
      "id": "e10",
      "label": "Victoria and Albert Museum",
      "type": "institution",
      "description": "Sold the Park Board casts of the original marble fragments, used for the new sculpture."
    }
  ],
  "links": [
    {
      "source": "e1",
      "target": "e3",
      "relation": "built for",
      "note": "",
      "grade": "verified",
      "grade_note": "",
      "docs": [
        "d1",
        "d2",
        "d3"
      ]
    },
    {
      "source": "e1",
      "target": "e4",
      "relation": "reproduces",
      "note": "",
      "grade": "verified",
      "grade_note": "",
      "docs": [
        "d1",
        "d2"
      ]
    },
    {
      "source": "e5",
      "target": "e1",
      "relation": "architect of",
      "note": "Named in the handbook.",
      "grade": "debated",
      "grade_note": "Moved down from Verified: only one independent source supports it.",
      "docs": [
        "d1"
      ]
    },
    {
      "source": "e6",
      "target": "e1",
      "relation": "describes as fire-proof",
      "note": "",
      "grade": "verified",
      "grade_note": "",
      "docs": [
        "d1",
        "d2"
      ]
    },
    {
      "source": "e2",
      "target": "e1",
      "relation": "keeps the brick walls of",
      "note": "",
      "grade": "debated",
      "grade_note": "Moved down from Verified: only one independent source supports it.",
      "docs": [
        "d3"
      ]
    },
    {
      "source": "e7",
      "target": "e2",
      "relation": "ordered",
      "note": "",
      "grade": "debated",
      "grade_note": "Moved down from Verified: only one independent source supports it.",
      "docs": [
        "d3"
      ]
    },
    {
      "source": "e10",
      "target": "e2",
      "relation": "supplied casts for",
      "note": "",
      "grade": "debated",
      "grade_note": "Moved down from Verified: only one independent source supports it.",
      "docs": [
        "d3"
      ]
    },
    {
      "source": "e8",
      "target": "e1",
      "relation": "describes as temporary",
      "note": "",
      "grade": "verified",
      "grade_note": "",
      "docs": [
        "d3",
        "d2"
      ]
    },
    {
      "source": "e9",
      "target": "e1",
      "relation": "records brick against fire in",
      "note": "",
      "grade": "debated",
      "grade_note": "Moved down from Verified: only one independent source supports it.",
      "docs": [
        "d2"
      ]
    },
    {
      "source": "e8",
      "target": "e6",
      "relation": "may be concealing the account in",
      "note": "No document supports this.",
      "grade": "speculation",
      "grade_note": "",
      "docs": []
    }
  ],
  "places": [
    {
      "id": "p1",
      "name": "Centennial Park, Nashville",
      "lat": 36.1497,
      "lng": -86.8133,
      "date": "1895 to 1931",
      "what_happened": "The Parthenon was built here for the 1897 exposition and rebuilt in concrete on the same site.",
      "claims": [
        "c1",
        "c2",
        "c3",
        "c4",
        "c5",
        "c6"
      ]
    },
    {
      "id": "p2",
      "name": "Acropolis, Athens",
      "lat": 37.9715,
      "lng": 23.7267,
      "date": "5th century BC",
      "what_happened": "Site of the original Parthenon that the Nashville building copies.",
      "claims": []
    },
    {
      "id": "p3",
      "name": "Victoria and Albert Museum, London",
      "lat": 51.4966,
      "lng": -0.1722,
      "date": "1920s",
      "what_happened": "Casts of the original marble fragments were bought from here to guide the new pediment sculpture.",
      "claims": [
        "c5"
      ]
    }
  ],
  "routes": [
    {
      "from": "p2",
      "to": "p1",
      "label": "Design reproduced",
      "grade": "verified"
    },
    {
      "from": "p3",
      "to": "p1",
      "label": "Casts of the marbles purchased",
      "grade": "debated"
    }
  ],
  "videos": [],
  "question": "What was the 1897 Nashville Parthenon built of, and why was it rebuilt?",
  "grade_counts": {
    "verified": 3,
    "debated": 3,
    "speculation": 3
  },
  "created_date": "2026-12-26T00:00:00Z"
};
