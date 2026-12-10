// Fictional samples only: example.com domains and RFC 5737 documentation IPs.

export const PHISHING_SAMPLE = `Received: from mail-relay.unknown-host.example by mx.example.net with ESMTP; Tue, 08 Dec 2026 03:12:44 +0000
Received: from [198.51.100.23] by mail-relay.unknown-host.example with SMTP; Tue, 08 Dec 2026 03:12:40 +0000
Authentication-Results: mx.example.net; spf=fail smtp.mailfrom=peoples-bank-secure-alerts.example.com; dkim=none; dmarc=fail header.from=peoples-bank-secure-alerts.example.com
From: "Peoples Bank Security" <alerts@peoples-bank-secure-alerts.example.com>
Reply-To: <claims-desk@mailbox-help.example.org>
Return-Path: <bounce@mailer-7781.example.net>
To: customer@example.com
Subject: URGENT: Your account will be suspended - verify your password now
Date: Tue, 08 Dec 2026 03:12:38 +0000
Message-ID: <a81f-77@mailer-7781.example.net>
MIME-Version: 1.0
Content-Type: text/html; charset="utf-8"

<html><body>
<p>Dear customer,</p>
<p>We detected unauthorized access to your account. You must verify your password and one-time code within 2 hours or your account will be closed permanently.</p>
<p><a href="http://198.51.100.45/secure/login">https://www.peoplesbank.example.com/verify</a></p>
<p>Also reply with your card number and online banking password to confirm your identity.</p>
</body></html>
`;

export const LEGIT_SAMPLE = `Received: from mail.example.com by mx.example.net with ESMTPS; Mon, 07 Dec 2026 09:02:11 +0000
Authentication-Results: mx.example.net; spf=pass smtp.mailfrom=example.com; dkim=pass header.d=example.com; dmarc=pass header.from=example.com
From: "Maya Rao" <maya.rao@example.com>
To: team@example.net
Subject: Thursday retrospective - agenda attached
Date: Mon, 07 Dec 2026 09:02:05 +0000
Message-ID: <d4c2-10@example.com>
MIME-Version: 1.0
Content-Type: text/plain; charset="utf-8"

Hi team,

The sprint retrospective is on Thursday at 10 AM in the usual meeting room.
Please add your notes to the shared board before then. No action is needed
beyond that, and feel free to reply if the time doesn't work for you.

Thanks,
Maya
`;
