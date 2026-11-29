import {OFFICIAL_ORIGIN} from "../testPlayerSession.mjs";
// Never copy the current address: it can contain a private invitation or a regie/test session.
export const PUBLIC_INVITATION_URL=OFFICIAL_ORIGIN+"/";
export const publicFacebookShareUrl=()=>"https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(PUBLIC_INVITATION_URL);
