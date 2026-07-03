from app.services.matching import skill_overlap, semantic_similarity


def test_skill_overlap():
    matched, missing = skill_overlap("python, sql, react", "python, sql, aws")
    assert matched == ["python", "sql"]
    assert missing == ["aws"]


def test_semantic_similarity_identical_text():
    score = semantic_similarity("python developer with fastapi experience", "python developer with fastapi experience")
    assert score > 0.9


def test_semantic_similarity_empty_text():
    assert semantic_similarity("", "python developer") == 0.0
