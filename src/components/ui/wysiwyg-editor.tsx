"use client";

import React from 'react';
import 'react-quill/dist/quill.snow.css';

// Since react-quill has compatibility issues with React 18 in Next.js,
// we'll use a simple textarea and instruct users on how to add basic HTML.
// This avoids client-side errors and dependency conflicts.

interface WysiwygEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function WysiwygEditor({ value, onChange }: WysiwygEditorProps) {
  return (
    <div className="bg-background rounded-md border border-input">
        <div className="p-2 border-b border-input text-xs text-muted-foreground">
            <p>You can use basic HTML for formatting, like &lt;b&gt;bold&lt;/b&gt;, &lt;i&gt;italics&lt;/i&gt;, and &lt;ul&gt;&lt;li&gt;lists&lt;/li&gt;&lt;/ul&gt;.</p>
        </div>
        <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full p-2 bg-transparent focus:outline-none min-h-[150px] text-base"
            placeholder="Enter your content here..."
        />
    </div>
  );
}