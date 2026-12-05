CREATE TABLE public.scores_globaux (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game TEXT NOT NULL CHECK (game IN ('progression', 'vrai-faux', 'bilan-suap', 'plaques-danger', 'etablissement-express', 'raccord-mystere', 'triage')),
  prenom TEXT NOT NULL CHECK (char_length(btrim(prenom)) BETWEEN 1 AND 20 AND prenom = btrim(prenom) AND prenom !~ '[[:cntrl:]]'),
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 100000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX scores_globaux_classement_idx ON public.scores_globaux (game, score DESC, created_at ASC);

GRANT SELECT, INSERT ON public.scores_globaux TO anon, authenticated;
GRANT ALL ON public.scores_globaux TO service_role;

ALTER TABLE public.scores_globaux ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lecture publique du classement"
ON public.scores_globaux FOR SELECT
TO anon, authenticated
USING (true);

CREATE POLICY "Ajout public d'un score valide"
ON public.scores_globaux FOR INSERT
TO anon        , authenticated
WITH CHECK (
  game IN ('progression', 'vrai-faux', 'bilan-suap', 'plaques-danger', 'etablissement-express', 'raccord-mystere', 'triage')
  AND char_length(btrim(prenom)) BETWEEN 1 AND 20
  AND prenom = btrim(prenom)
  AND prenom !~ '[[:cntrl:]]'
  AND score BETWEEN 1 AND 100000
);