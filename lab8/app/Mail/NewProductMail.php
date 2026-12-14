<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Лише вміст листа; у чергу його ставить Job SendNewProductEmail. */
class NewProductMail extends Mailable
{
    public function __construct(
        public string $title,
        public string $url,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Новий товар: '.$this->title);
    }

    public function content(): Content
    {
        return new Content(markdown: 'mail.products.created');
    }
}