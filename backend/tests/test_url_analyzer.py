from app.url_analyzer import analyze_urls


def test_plain_text_urls_are_extracted_without_network_requests() -> None:
    parsed = {
        "plain_text_body": "Open https://example.com/report and http://203.0.113.10/login.",
        "html_body": None,
    }

    urls, findings = analyze_urls(parsed)

    assert len(urls) == 2
    assert any(item["url"] == "http://203.0.113.10/login" for item in urls)
    assert any(item["suspicious"] for item in urls)
    assert any(finding["reason"] == "Uses an IP-literal host." for finding in findings)


def test_html_anchor_destination_and_link_text_mismatch() -> None:
    parsed = {
        "plain_text_body": None,
        "html_body": '<a href="https://evil.example/verify">https://company.example/account</a>',
    }

    urls, findings = analyze_urls(parsed)

    assert any(item["url"] == "https://evil.example/verify" for item in urls)
    assert any("different destination host" in finding["reason"] for finding in findings)


def test_url_shortener_is_reported_and_repeated_urls_are_deduplicated() -> None:
    parsed = {
        "plain_text_body": "Visit https://bit.ly/a then https://bit.ly/a",
        "html_body": None,
    }

    urls, findings = analyze_urls(parsed)

    assert len(urls) == 1
    assert urls[0]["suspicious"] is True
    assert any("URL-shortening" in finding["reason"] for finding in findings)
