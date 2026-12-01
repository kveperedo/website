import { EditorTextField } from "../fields/editor-field";
import { ProfileLinksField } from "./profile-links-field";

export const ProfileInspector = () => {
    return (
        <div className="grid gap-3">
            <EditorTextField name="profile.fullName" label="Full name" />
            <EditorTextField
                name="profile.headline"
                label="Headline"
                placeholder="Senior Frontend Engineer"
            />
            <EditorTextField name="profile.location" label="Location" />
            <EditorTextField name="profile.email" label="Email" type="email" />
            <ProfileLinksField />
        </div>
    );
};
