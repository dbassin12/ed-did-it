"""The pitch of a recording."""
import numpy as np, parselmouth
SR=24000
def pitch(x,lo=110,hi=480):
    s=parselmouth.Sound(np.asarray(x,float),SR); p=s.to_pitch_ac(time_step=.005,pitch_floor=lo,pitch_ceiling=hi,voicing_threshold=.35,octave_jump_cost=.6,voiced_unvoiced_cost=.2); return s,p
def tune(x,lo=110,hi=480):
    """Pitch every 5 ms, 0 where there is none."""
    _,p=pitch(x,lo,hi); return p.xs(),p.selected_array['frequency']
